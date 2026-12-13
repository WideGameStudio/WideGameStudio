/* FISH ME! Creator Crew weekly board (creator-board.html). Reads DATA from js/creator-board-data.js. */
(function () {
  "use strict";
  /* creators who joined mid-week only get videos from the day they joined (since);
     the ones from before move to DATA.earlier, which is shown but never counted */
  const since = Object.fromEntries(DATA.creators.filter(c => c.since).map(c => [c.name, c.since]));
  const pre = v => since[v.creator] && v.date < since[v.creator];
  DATA.earlier = (DATA.earlier || []).concat(DATA.videos.filter(pre).map(v => ({ ...v, joined: since[v.creator] })));
  DATA.videos = DATA.videos.filter(v => !pre(v));
  DATA.history = DATA.history || []; /* approved videos from earlier weeks: only used for tier-up progress */
  const MAX_PAID = DATA.maxPaid || Infinity;
  const $ = s => document.querySelector(s);
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = n => n == null ? "–" : n.toLocaleString("en-US");
  const DIA = '<img class="dia" src="img/creator-crew/diamond.svg" alt="Diamonds">';
  const day = (d, o = { weekday: "short", month: "short", day: "numeric" }) => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { ...o, timeZone: "UTC" });
  const LABEL = { ok: "Approved", wait: "Waiting for a Reviewer", bad: "Missing #FISHME" };
  const chip = s => `<span class="st ${s}">${LABEL[s]}</span>`;
  const img = (src, cls = "", alt = "") => `<img${cls ? ` class="${cls}"` : ""} src="${esc(src)}" alt="${esc(alt)}" loading="lazy">`;
  const byName = Object.fromEntries(DATA.creators.map(c => [c.name, c]));
  const tierOf = n => DATA.tiers[byName[n]?.tier] || DATA.tiers.Bait;
  const platOf = link => link.includes("tiktok") ? "TikTok" : "YouTube";

  const stats = DATA.creators.map(c => {
    /* paidTier: someone who just moved up still gets this week's Diamonds at their old tier's rate */
    const t = DATA.tiers[c.paidTier || c.tier], vids = DATA.videos.filter(v => v.creator === c.name);
    const ok = vids.filter(v => v.status === "ok").length, wait = vids.filter(v => v.status === "wait").length;
    const older = DATA.earlier.filter(v => v.creator === c.name).sort((a, b) => b.date.localeCompare(a.date));
    /* only MAX_PAID videos a week are paid: approved ones first, then waiting ones fill what's left */
    const paid = Math.min(ok, MAX_PAID), paidWait = Math.min(wait, MAX_PAID - paid);
    /* notice: one short status shown on the row and at the top of the video list */
    const everOk = c.postedBefore || vids.some(v => v.status === "ok") || DATA.history.some(v => v.creator === c.name && v.status === "ok");
    const untagged = vids.filter(v => v.note && /No #FISHME/.test(v.note)).length;
    const notice = c.gone ? { k: "gone", tag: "⚠ Account can't be seen", text: `We can't see your account: ${c.gone}. Open a ticket with your current link so your videos can count.` }
      : !everOk ? { k: "never", tag: "✖ No FISH ME! video since you were selected", text: "We haven't found any FISH ME! video from you since you joined the Creator Crew. Post your first one to start earning Diamonds!" }
      : !vids.length ? { k: "noweek", tag: "⏸ No FISH ME! video this week", text: `No FISH ME! video was posted between ${day(DATA.weekStart, { month: "short", day: "numeric" })} and ${day(DATA.payday, { month: "short", day: "numeric" })}.` }
      : untagged ? { k: "tags", tag: "# Forgot #FISHME", text: `${untagged} of your videos this week had no #FISHME in the caption. We counted them this time, but please add #FISHME discord.gg/fishmevr to every video.` } : null;
    return { ...c, notice, vids, older, posted: vids.length, tagged: ok + wait, paid, capped: ok + wait > MAX_PAID,
      diamonds: t.monthly ? 0 : paid * t.rate, pending: t.monthly ? 0 : paidWait * t.rate };
  });

  /* toast + copy */
  const toast = $("#toast"); let tt = 0;
  function say(msg) { toast.textContent = msg; toast.classList.add("on"); clearTimeout(tt); tt = setTimeout(() => toast.classList.remove("on"), 2000); }
  async function copy(text) {
    try { await navigator.clipboard.writeText(text); say("Copied: " + text); }
    catch { say("Copy this: " + text); }
  }
  document.addEventListener("click", e => { const b = e.target.closest("[data-copy]"); if (b) copy(b.dataset.copy); });

  function confetti(x, y, n = 26) {
    if (still) return;
    const cols = ["#ffd23f", "#1e9fe8", "#ff7a1f", "#34b249", "#f515b8", "#fff6e0"];
    for (let i = 0; i < n; i++) {
      const c = document.createElement("i"); c.className = "confetti";
      const a = Math.random() * Math.PI * 2, d = 80 + Math.random() * 160;
      c.style.cssText = `left:${x}px;top:${y}px;background:${cols[i % cols.length]};--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 60}px;--r:${Math.random() * 720 - 360}deg`;
      document.body.append(c); setTimeout(() => c.remove(), 1200);
    }
  }

  /* payday card */
  (function () {
    const totalDia = stats.reduce((a, s) => a + s.diamonds, 0), totalPend = stats.reduce((a, s) => a + s.pending, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const days = Math.round((new Date(DATA.payday + "T00:00:00") - today) / 86400000);
    const when = days > 1 ? `in ${days} days` : days === 1 ? "tomorrow!" : days === 0 ? "today!" : "paid";
    $("#payday").innerHTML = `
      <img class="rays" src="img/creator-crew/fx-rays.webp" alt="" aria-hidden="true">
      <div class="pd-top"><div><div class="pd-k">Next payday</div><div class="pd-day">${day(DATA.payday, { weekday: "long", month: "short", day: "numeric" })}</div></div><span class="pd-when">${when}</span></div>
      <div class="pd-stats">
        <div class="pd-stat"><b class="num">${DATA.videos.length}</b><small>FISH ME! videos this week</small></div>
        <div class="pd-stat"><b class="num">${stats.filter(s => s.posted).length}</b><small>creators posted</small></div>
        ${DATA.gemNote ? `<div class="pd-stat wide gemnote"><span class="gn-ic" aria-hidden="true">💎</span><small>${esc(DATA.gemNote)}</small></div>` : `<div class="pd-stat wide"><b class="num">${DIA}<span>${fmt(totalDia)}</span></b><small>Diamonds going out ${day(DATA.payday, { weekday: "long" })}${totalPend ? ` · +${fmt(totalPend)} if Reviewers approve the waiting videos` : " · all tagged videos approved"}</small></div>`}
      </div>
      <div class="pd-k pd-note">Videos posted ${day(DATA.weekStart, { month: "short", day: "numeric" })} – ${day(DATA.payday, { month: "short", day: "numeric" })} count. This page updates every Saturday, Diamonds go out every Sunday.${DATA.maxPaid ? ` Up to ${DATA.maxPaid} paid videos a week, no spam.` : ""}</div>`;
  })();

  /* this week's counting dates, shown above the schedule */
  $("#window").innerHTML = `<span class="w-k">📅 Videos that count this week</span><span class="w-d">${day(DATA.weekStart, { weekday: "long", month: "short", day: "numeric" })} – ${day(DATA.payday, { weekday: "long", month: "short", day: "numeric" })}</span><span class="w-n">Only FISH ME! videos posted between these dates count. Videos posted before or after them won't count.</span>`;

  /* podiums */
  function podium(el, key, unit) {
    const top = [...DATA.videos].sort((a, b) => (b[key] ?? 0) - (a[key] ?? 0) || b.views - a.views).slice(0, 3);
    const suf = ["st", "nd", "rd"];
    if (!top.length) { el.innerHTML = `<p class="tu-empty">No videos counted yet this week. The top 3 show up when this page updates on Saturday.</p>`; return; }
    el.innerHTML = top.map((v, i) => {
      const t = tierOf(v.creator), c = byName[v.creator];
      // the whole card opens the creator's channel; the video button inside still opens the video
      const channel = c.link ? `<a class="pcard-link" href="${esc(c.link)}" target="_blank" rel="noopener" aria-label="Open ${esc(c.profile || c.discord)}'s ${platOf(c.link)} channel"></a>` : "";
      return `<article class="place p${i + 1}${c.link ? " has-link" : ""}" aria-label="${i + 1}${suf[i]} place">
        ${channel}
        <div class="pcard">
          ${i === 0 ? '<svg class="crown" viewBox="0 0 64 44" aria-hidden="true"><use href="#crown"/></svg>' : ""}
          <div class="pav">${img(c.avatar)}<span class="tier-dot">${img(t.icon, "", c.tier)}</span></div>
          <div class="pname">${esc(c.discord)}</div><div class="phandle">${esc(c.profile)} <span class="pl ${v.platform.toLowerCase()}">${v.platform}</span></div>
          <div class="pbig num">${fmt(v[key])}<small>${unit}</small></div>
          <p class="ptitle">${esc(v.title)}</p>
          <div class="pfoot"><a class="plat" href="${esc(v.url)}" target="_blank" rel="noopener">▶ ${v.platform}</a>${chip(v.status)}</div>
        </div>
        <div class="block stroke">${i + 1}<sup>${suf[i]}</sup></div>
      </article>`;
    }).join("");
  }
  podium($("#top-views"), "views", "views");
  podium($("#top-likes"), "likes", "likes");
  document.querySelectorAll(".place.p1").forEach(p => p.addEventListener("click", e => { if (!e.target.closest("a:not(.pcard-link)")) confetti(e.clientX, e.clientY); }));

  /* the crew, tier by tier */
  const chev = '<span class="chev" aria-hidden="true"><svg viewBox="0 0 12 12"><path d="M4 2l4 4-4 4" fill="none" stroke="#4a2b16" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>';
  /* gemNote: while set, every Diamond amount is hidden and the note shows instead */
  if (DATA.gemNote) $("#tiers-title").textContent = "The crew by tier";
  $("#tiers").innerHTML = Object.entries(DATA.tiers).map(([name, t]) => {
    const list = stats.filter(s => s.tier === name).sort((a, b) => (DATA.gemNote ? 0 : b.diamonds - a.diamonds) || b.pending - a.pending || b.posted - a.posted || a.name.localeCompare(b.name));
    const rows = list.map(s => {
      const plat = platOf(s.link);
      const extra = (s.extra || []).map(u => { const p = platOf(u); return `<a href="${esc(u)}" target="_blank" rel="noopener" aria-label="${esc(s.profile || s.discord)} on ${p}"><span class="pl ${p.toLowerCase()}">${p}</span></a>`; }).join("");
      const vids = s.vids.length ? s.vids.map(v => `<div class="vitem"><span class="pf">${v.platform === "YouTube" ? "YT" : "TT"}</span>
          <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>
          <span class="m num">${day(v.date)} · ${fmt(v.views)} views · ${fmt(v.likes)} likes</span>${chip(v.status)}</div>
          ${v.note ? `<p class="vnote">${esc(v.note)}</p>` : ""}`).join("")
        : "";
      const older = s.older.length ? `<p class="vold-h">Earlier FISH ME! videos · not counted this week</p>` + s.older.map(v => `<div class="vitem old"><span class="pf">${v.platform === "YouTube" ? "YT" : "TT"}</span>
          <a href="${esc(v.url)}" target="_blank" rel="noopener">${esc(v.title)}</a>
          <span class="m num">${day(v.date)} · ${fmt(v.views)} views · ${fmt(v.likes)} likes</span><span class="st old">${v.joined ? `Before you joined (${day(v.joined, { month: "short", day: "numeric" })})` : "Before this week"}</span></div>`).join("") : "";
      const cap = s.capped && !t.monthly && !DATA.gemNote ? `<p class="vnote cap"><b>${s.paid} of ${s.tagged} approved videos paid.</b> We pay up to ${MAX_PAID} videos a week. Do not spam videos for more Diamonds.</p>` : "";
      const heads = s.note ? `<p class="vnote"><b>Heads up:</b> ${esc(s.note)}</p>` : "";
      /* zeroWhy: why this creator gets no Diamonds this week */
      const why = !DATA.gemNote && !s.diamonds && !t.monthly && DATA.zeroWhy && DATA.zeroWhy[s.name] ? `<p class="vnote cap"><b>Why no Diamonds this week:</b> ${esc(DATA.zeroWhy[s.name])}</p>` : "";
      /* remove: reason this creator will soon leave the program (shown on the row and inside it) */
      const rmTag = s.remove ? `<span class="rm-tag"><span class="rm-h">Will be removed from the program soon</span><em>Reason: ${esc(s.remove)}</em></span>` : "";
      const upTag = s.paidTier && s.paidTier !== s.tier ? `<span class="up-tag">⬆ Tiering up: ${esc(s.paidTier)} → ${esc(s.tier)}</span>` : "";
      const ntTag = s.notice ? `<span class="nt-tag ${s.notice.k}">${s.notice.tag}</span>` : "";
      const ntNote = s.notice ? `<p class="vnote nt"><b>${s.notice.tag.replace(/^\S+ /, "")}:</b> ${esc(s.notice.text)}</p>` : "";
      const upNote = s.paidTier && s.paidTier !== s.tier && !DATA.gemNote ? `<p class="vnote"><b>You tiered up to ${esc(s.tier)}!</b> This week is still paid at the ${esc(s.paidTier)} rate. From next week you earn ${fmt(DATA.tiers[s.tier].rate)} per approved video.</p>` : "";
      const rmNote = s.remove ? `<p class="vnote rm"><b>Will be removed from the program soon.</b> Reason: ${esc(s.remove)}. Think this is a mistake? Open a ticket with your current channel link.</p>` : "";
      const gems = DATA.gemNote ? "" : t.monthly ? `<b>Monthly</b>` : `<b class="num${s.diamonds ? "" : " zero"}">${DIA}${fmt(s.diamonds)}</b>${s.pending ? `<small>+${fmt(s.pending)} if approved</small>` : ""}`;
      return `<details class="row${s.remove ? " remove" : ""}"><summary>
          <span class="who">${img(s.avatar)}<span class="who-t"><b>${esc(s.discord)}</b>${upTag}${ntTag}${rmTag}${s.link ? `<span class="chans"><a href="${esc(s.link)}" target="_blank" rel="noopener"><span class="hd">${esc(s.profile)}</span><span class="pl ${plat.toLowerCase()}">${plat}</span></a>${extra}</span>` : `<span class="nolink">No channel link yet</span>`}</span></span>
          <span class="cnt"><b class="num${s.posted ? "" : " zero"}">${s.posted}</b></span>
          <span class="gems">${gems}</span>${chev}</summary>
        <div class="vlist">${ntNote}${rmNote}${cap}${heads}${upNote}${why}${vids}${older}</div></details>`;
    }).join("");
    return `<article class="tier ${t.cls}">
      <div class="thead">
        <div class="ticon">${img(t.icon, "", `${name} role icon`)}</div>
        <div class="tid"><span class="tnum">${t.level} · ${list.length} creator${list.length === 1 ? "" : "s"}</span><h3>${name}</h3></div>
        <div class="trate"><span class="amt num">${DIA}${fmt(t.rate)}</span><small>${t.unit}</small></div>
      </div>
      ${DATA.gemNote && list.length ? `<p class="tier-gemnote">💎 ${esc(DATA.gemNote)}</p>` : ""}
      ${list.length ? `<div class="roster"><div class="cols"><span>Creator</span><span>Videos ${day(DATA.weekStart, { month: "short", day: "numeric" })} – ${day(DATA.payday, { month: "short", day: "numeric" })}</span><span>${DATA.gemNote ? "" : "Sunday Diamonds"}</span><span></span></div>${rows}</div>`
        : `<p class="empty-tier">No ${name}s yet. Keep posting and you could be the first!</p>`}
    </article>`;
  }).join("");

  /* tier up. Bait -> Angler: Catch Points from approved videos (striped bar for waiting ones) or the views shortcut.
     Angler -> Captain: reach ONE of the view goals with this week's approved videos (no video-count requirement). */
  const NEXT = {
    Bait: { to: "Angler", points: 5, short: { n: 2, views: 2000 }, shortText: "2 videos with 2,000+ views", ok: "1 Reviewer says OK" },
    Angler: { to: "Captain", goals: [{ n: 6, views: 5000 }, { n: 2, views: 15000 }, { n: 1, views: 30000 }] /* easy -> hard */, ok: "2 Reviewers say OK" }
  };
  const pts = v => v.idea ? 2 : 1;
  const goalTxt = g => `${g.n} video${g.n > 1 ? "s" : ""} with ${fmt(g.views)}+ views${g.n > 1 ? " each" : ""}`;
  $("#tu-rules").innerHTML = Object.entries(NEXT).map(([from, r]) => `<span class="tu-rule${r.goals ? " new" : ""}">${img(DATA.tiers[from].icon)}<span><b>${from} → ${r.to}:</b> ${r.goals
    ? `reach one of these view goals within one week: ${r.goals.map(goalTxt).join(", or ")}`
    : `${r.points} Catch Points, or ${r.shortText}`}</span></span>`).join("");
  const climbers = stats.filter(s => NEXT[s.tier]).map(s => {
    const r = NEXT[s.tier];
    const okV = [...s.vids, ...DATA.history.filter(v => v.creator === s.name)].filter(v => v.status === "ok"), waitV = s.vids.filter(v => v.status === "wait");
    const have = okV.reduce((a, v) => a + pts(v), 0) + (s.pointsBefore || 0), maybe = waitV.reduce((a, v) => a + pts(v), 0);
    if (r.goals) {
      /* view goals only count this week's approved videos (not history) */
      const weekV = s.vids.filter(v => v.status === "ok");
      const nv = weekV.length, goals = r.goals.map(g => ({ ...g, got: weekV.filter(v => v.views >= g.views).length }));
      const hit = goals.some(g => g.got >= g.n), best = Math.max(...goals.map(g => Math.min(1, g.got / g.n)));
      return { ...s, r, have: nv, maybe: waitV.length, goals, hit, ready: hit, pct: best, pctMaybe: best };
    }
    const big = okV.filter(v => v.views >= r.short.views).length;
    const ready = have >= r.points || big >= r.short.n || s.vids.filter(v => v.status === "ok").length >= 5; /* 5+ approved videos in one week also moves a Bait up */
    return { ...s, r, have, maybe, big, ready, pct: Math.min(1, have / r.points), pctMaybe: Math.min(1, (have + maybe) / r.points) };
  }).filter(c => c.have || c.maybe).sort((a, b) => b.ready - a.ready || b.pct - a.pct || b.pctMaybe - a.pctMaybe);
  $("#gates").innerHTML = climbers.length ? climbers.map(c => `
    <article class="gate-card${c.ready ? " ready" : ""}">
      <div class="gc-top">${img(c.avatar, "gc-av")}
        <div class="gc-name"><b>${esc(c.discord)}</b><span>${esc(c.profile)} · ${platOf(c.link)}</span>
          <span class="gc-path"><i>${img(DATA.tiers[c.tier].icon)}</i>${c.tier}<em aria-hidden="true">›</em><i>${img(DATA.tiers[c.r.to].icon)}</i>${c.r.to}</span></div></div>
      ${c.ready ? `<span class="gc-ready">Ready to tier up! ${c.r.ok} · moves up on Wednesday</span>` : ""}
      ${c.r.goals ? "" : `<div class="meter"><div class="meter-l"><span>Catch Points</span><span><b class="num">${c.have}</b> / ${c.r.points}</span></div>
        <div class="bar"><span class="ghost" style="width:${(c.pctMaybe * 100).toFixed(1)}%"></span><span class="fill" data-w="${(c.pct * 100).toFixed(1)}" style="width:0"></span></div></div>`}
      ${c.r.goals ? `<p class="gc-note">${c.hit ? "<b>View goal reached!</b>" : "Reach one view goal with this week's videos to become Captain:"}</p>
      <ul class="gc-goals">${c.goals.map(g => `<li class="${g.got >= g.n ? "done" : ""}"><b class="num">${Math.min(g.got, g.n)} / ${g.n}</b> video${g.n > 1 ? "s" : ""} with ${fmt(g.views)}+ views</li>`).join("")}</ul>`
      : `<p class="gc-note">${c.maybe ? `<b>+${c.maybe}</b> more if the waiting videos get approved. ` : ""}${c.ready ? "" : `${Math.max(0, c.r.points - c.have)} to go.`} Shortcut: ${c.big} of ${c.r.short.n} videos with ${fmt(c.r.short.views)}+ views.</p>`}
    </article>`).join("") : `<p class="tu-empty">No Catch Points yet this round. Post your first approved video to start climbing!</p>`;
  const fillIO = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.querySelectorAll(".fill").forEach(f => f.style.width = f.dataset.w + "%"); fillIO.unobserve(e.target); }
  }), { threshold: .3 });
  document.querySelectorAll(".gate-card").forEach(g => still ? g.querySelectorAll(".fill").forEach(f => f.style.width = f.dataset.w + "%") : fillIO.observe(g));

  /* the dive: rising bubbles you can pop, fish you can catch */
  let caught = 0;
  const seaFish = $("#sea-fish"), bubbles = $("#bubbles");
  function splash(x, y, host) {
    for (let i = 0; i < 10; i++) {
      const s = document.createElement("i"); s.className = "splash";
      const a = Math.random() * Math.PI * 2, d = 30 + Math.random() * 50;
      s.style.cssText = `left:${x}px;top:${y}px;--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d}px`;
      host.append(s); setTimeout(() => s.remove(), 700);
    }
  }
  if (!still) {
    for (let i = 0; i < 22; i++) {
      const b = document.createElement("i");
      b.style.cssText = `left:${Math.random() * 100}%;--s:${10 + Math.random() * 28}px;--t:${12 + Math.random() * 14}s;--d:${-Math.random() * 22}s;--x:${(Math.random() - .5) * 80}px`;
      b.addEventListener("click", () => { b.classList.add("pop"); setTimeout(() => { b.classList.remove("pop"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; }, 320); });
      bubbles.append(b);
    }
    const school = [
      { src: DATA.tiers.Angler.icon, w: 70, top: 14, t: 19, d: 0 },
      { src: DATA.tiers.Admiral.icon, w: 56, top: 38, t: 24, d: -9 },
      { src: DATA.tiers.Angler.icon, w: 48, top: 58, t: 27, d: -15 },
      { src: DATA.tiers.Admiral.icon, w: 64, top: 80, t: 21, d: -4 }
    ];
    const lines = ["Bonk! Nice catch!", "Got one! Don't let it run!", "That fish fought back!", "Into the bucket it goes!", "Secret fish? Nope, just a regular one."];
    school.forEach(f => {
      const b = document.createElement("button"); b.type = "button"; b.title = "Catch me!";
      b.style.cssText = `top:${f.top}%;--w:${f.w}px;--t:${f.t}s;--d:${f.d}s`;
      b.innerHTML = `<img src="${esc(f.src)}" alt="" aria-hidden="true">`;
      b.addEventListener("click", e => {
        if (b.classList.contains("hit")) return;
        const r = seaFish.getBoundingClientRect(); splash(e.clientX - r.left, e.clientY - r.top, seaFish);
        b.classList.add("hit"); caught++;
        $("#catch-count").textContent = `🎣 Fish caught: ${caught}`;
        say(lines[caught % lines.length]);
        setTimeout(() => { b.classList.remove("hit"); b.style.animation = "none"; void b.offsetWidth; b.style.animation = ""; }, 900);
      });
      seaFish.append(b);
    });
  }

  /* idea board */
  const doneBy = {};
  DATA.videos.forEach(v => { if (v.idea && v.status === "ok") (doneBy[v.idea] ||= []).push(v.creator); });
  $("#idea-list").innerHTML = IDEAS.map(([h, p], i) => {
    const n = i + 1, who = doneBy[n];
    return `<li class="idea${who ? " done-by" : ""}" data-n="${n}"><span class="n">#${n}</span><h3>${esc(h)}</h3><p>${esc(p)}</p>
      ${who ? `<span class="made">✓ Made this week by ${who.map(w => esc(byName[w]?.discord || w)).join(", ")}</span>` : ""}
      <button class="copy" type="button" data-copy="Idea #${n} #FISHME discord.gg/fishmevr" aria-label="Copy caption tag for idea ${n}">Copy tag</button></li>`;
  }).join("");
  const ideaEls = [...document.querySelectorAll(".idea")], search = $("#idea-search"), total = ideaEls.length;
  $("#idea-count").textContent = `${total} ideas`;
  search.addEventListener("input", () => {
    const q = search.value.trim().toLowerCase().replace(/^#/, ""); let shown = 0;
    ideaEls.forEach(li => { const hit = !q || li.textContent.toLowerCase().includes(q) || li.dataset.n === q; li.hidden = !hit; if (hit) shown++; });
    $("#idea-count").textContent = shown === total ? `${total} ideas` : `${shown} of ${total} ideas`;
    $("#no-ideas").style.display = shown ? "none" : "block";
  });
  $("#cast").addEventListener("click", () => {
    if (search.value) { search.value = ""; search.dispatchEvent(new Event("input")); }
    ideaEls.forEach(li => li.classList.remove("picked"));
    const li = ideaEls[Math.floor(Math.random() * total)];
    void li.offsetWidth; li.classList.add("picked");
    li.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
    say(`You caught idea #${li.dataset.n}: ${li.querySelector("h3").textContent}`);
  });

  /* top bar: underline the section in view */
  const navLinks = [...document.querySelectorAll('.topbar ul a[href^="#"]')];
  const spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) navLinks.forEach(a => a.classList.toggle("on", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  navLinks.forEach(a => { const s = document.querySelector(a.getAttribute("href")); if (s) spy.observe(s); });

  /* hero parallax + footer */
  const heroImg = document.querySelector(".hero-art img"); let pt = false;
  if (!still) addEventListener("scroll", () => {
    if (pt) return; pt = true;
    requestAnimationFrame(() => { if (scrollY < innerHeight * 1.2) heroImg.style.translate = "0 " + (scrollY * .3).toFixed(1) + "px"; pt = false; });
  }, { passive: true });
  /* weekly update countdown: the board is updated every Saturday at 17:00 Türkiye time (UTC+3, no daylight saving) = Saturday 14:00 UTC */
  const REFRESH_UTC_DAY = 6 /* Saturday */, REFRESH_UTC_HOUR = 14, NOW_FOR = 60 * 1000, WEEK = 7 * 86400000;
  const rf = $("#refresh"), rfD = $("#rf-d"), rfH = $("#rf-h"), rfM = $("#rf-m"), rfS = $("#rf-s");
  const nextRefresh = from => {
    const t = new Date(from); t.setUTCHours(REFRESH_UTC_HOUR, 0, 0, 0);
    t.setUTCDate(t.getUTCDate() + (REFRESH_UTC_DAY - t.getUTCDay() + 7) % 7);
    if (t <= from) t.setUTCDate(t.getUTCDate() + 7);
    return t;
  };
  const pad = n => String(n).padStart(2, "0");
  function tick() {
    const now = Date.now();
    const last = nextRefresh(new Date(now - WEEK)).getTime(); /* most recent Saturday 14:00 UTC */
    const inWindow = now - last < NOW_FOR;
    rf.classList.toggle("now", inWindow);
    const left = Math.max(0, nextRefresh(new Date(now)).getTime() - now), sec = Math.floor(left / 1000);
    rfD.textContent = Math.floor(sec / 86400); rfH.textContent = pad(Math.floor(sec / 3600) % 24); rfM.textContent = pad(Math.floor(sec / 60) % 60); rfS.textContent = pad(sec % 60);
    rf.classList.toggle("soon", left < 10 * 60 * 1000);
    setTimeout(tick, 1000 - (now % 1000) + 5);
  }
  tick();

  $("#checked").textContent = `Views and likes checked ${day(DATA.checked, { weekday: "long", month: "short", day: "numeric" })}. Numbers keep growing after that.`;
  document.getElementById("year").textContent = new Date().getFullYear();
})();

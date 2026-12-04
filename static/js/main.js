(() => {
  const D = window.E2RUA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const NS = "http://www.w3.org/2000/svg";
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const model = Object.fromEntries(D.models.map((m) => [m.id, m]));

  function svgEl(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (parent) parent.appendChild(e);
    return e;
  }
  function svgRoot(host, w, h) {
    host.innerHTML = "";
    return svgEl("svg", { viewBox: `0 0 ${w} ${h}`, role: "img" }, host);
  }
  const tip = document.createElement("div");
  tip.className = "tooltip";
  document.body.appendChild(tip);
  function showTip(e, html) { tip.innerHTML = html; tip.style.opacity = 1; tip.style.left = e.clientX + 14 + "px"; tip.style.top = e.clientY + 14 + "px"; }
  function hideTip() { tip.style.opacity = 0; }
  function onVisible(node, fn, threshold = 0.25) {
    const io = new IntersectionObserver((es) => es.forEach((x) => { if (x.isIntersecting) { fn(); io.disconnect(); } }), { threshold });
    io.observe(node);
  }

  /* ---------------- hero network ---------------- */
  (function heroCanvas() {
    const c = $("#hero-canvas");
    if (!c) return;
    const ctx = c.getContext("2d");
    let w, h, pts;
    const N = 64;
    function resize() {
      const r = window.devicePixelRatio || 1;
      w = c.clientWidth; h = c.clientHeight;
      c.width = w * r; c.height = h * r; ctx.setTransform(r, 0, 0, r, 0, 0);
      pts = Array.from({ length: N }, () => ({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.35, vy: (Math.random() - 0.5) * 0.35, g: Math.random() < 0.5 }));
    }
    let mouse = { x: -999, y: -999 };
    c.parentElement.addEventListener("mousemove", (e) => { const b = c.getBoundingClientRect(); mouse = { x: e.clientX - b.left, y: e.clientY - b.top }; });
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const p of pts) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;
      }
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 150) { ctx.strokeStyle = `rgba(47,111,181,${0.16 * (1 - d / 150)})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      for (const p of pts) {
        const near = Math.hypot(p.x - mouse.x, p.y - mouse.y) < 120;
        ctx.fillStyle = p.g ? `rgba(63,160,106,${near ? 0.9 : 0.45})` : `rgba(47,111,181,${near ? 0.9 : 0.45})`;
        ctx.beginPath(); ctx.arc(p.x, p.y, near ? 3.2 : 2.2, 0, Math.PI * 2); ctx.fill();
      }
      if (!reduce) requestAnimationFrame(tick);
    }
    resize(); tick();
    window.addEventListener("resize", resize);
  })();

  /* ---------------- nav, reveal, counters ---------------- */
  const nav = $("#topnav");
  window.addEventListener("scroll", () => nav.classList.toggle("show", window.scrollY > window.innerHeight * 0.6), { passive: true });
  const sections = ["overview", "benchmark", "results", "evaluator", "code", "bibtex"].map((id) => document.getElementById(id));
  const navObs = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) $$(".nav-links a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + e.target.id));
  }), { rootMargin: "-45% 0px -50% 0px" });
  sections.forEach((s) => s && navObs.observe(s));

  const rev = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); rev.unobserve(e.target); } }), { threshold: 0.12 });
  $$(".reveal").forEach((n) => rev.observe(n));
  setTimeout(() => $$(".hero .reveal").forEach((n, i) => setTimeout(() => n.classList.add("in"), i * 120)), 80);

  function countUp(node) {
    const target = +node.dataset.count, t0 = performance.now(), dur = 1400;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      node.textContent = Math.round(target * e).toLocaleString("en-US");
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  $$("[data-count]").forEach((n) => onVisible(n, () => countUp(n), 0.6));

  /* ---------------- video wall ---------------- */
  (function videoWall() {
    const wall = $("#video-wall");
    D.clips.forEach(([slug, label, where, speed], i) => {
      const t = document.createElement("div");
      t.className = "vtile" + (slug === "classify_h5" ? " h5" : "");
      t.innerHTML = `<video muted playsinline loop preload="none" poster="static/videos/${slug}.jpg"><source src="static/videos/${slug}.mp4" type="video/mp4"></video>
        <div class="speed">×${speed}</div><div class="vcap"><b>${label}</b><span>${where}</span></div>`;
      wall.appendChild(t);
      setTimeout(() => onVisible(t, () => t.classList.add("in"), 0.1), 0);
      t.style.transitionDelay = (i % 4) * 70 + "ms";
    });
    const vo = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target.querySelector("video");
      if (e.isIntersecting) { v.preload = "auto"; v.play().catch(() => {}); } else v.pause();
    }), { threshold: 0.3 });
    $$(".vtile").forEach((t) => vo.observe(t));
  })();

  /* ---------------- task gallery + modal ---------------- */
  (function tasks() {
    const grid = $("#task-grid");
    D.tasks.forEach(([slug, name, src], i) => {
      const t = document.createElement("div");
      t.className = "task";
      t.dataset.src = src;
      t.innerHTML = `<img src="static/scenes/${slug}__ID1.jpg" alt="${name}" loading="lazy"><span class="tbadge ${src}">${src === "R" ? "RoboDojo" : "New"}</span>
        <span class="tnum">${String(i + 1).padStart(2, "0")}</span><div class="tname">${name}</div>`;
      t.addEventListener("click", () => openTask(i));
      grid.appendChild(t);
    });
    $$("#task-filter .chip").forEach((b) => b.addEventListener("click", () => {
      $$("#task-filter .chip").forEach((x) => x.classList.toggle("active", x === b));
      const f = b.dataset.filter;
      $$(".task").forEach((t) => t.classList.toggle("hide", f !== "all" && t.dataset.src !== f));
    }));
    const modal = $("#modal");
    function openTask(i) {
      const [slug, name, src, limit, goal, nb, nrec] = D.tasks[i];
      $("#modal-img").src = `static/scenes/${slug}__ID1.jpg`;
      $("#modal-title").textContent = `${String(i + 1).padStart(2, "0")} · ${name}`;
      $("#modal-goal").textContent = goal;
      $("#modal-tags").innerHTML = `<span>${src === "R" ? "From RoboDojo" : "New in e²RUA"}</span><span>native limit ${limit.toLocaleString()} controls</span><span>${src === "R" ? "progress: native stage scores" : "progress: predefined milestones (≤ 90)"}</span>`;
      const strip = [["ID", 5], ["V", 3], ["S", 3], ["B", nb], ["REC", nrec]];
      $("#modal-strip").innerHTML = strip.map(([c, n]) => `<span class="${n ? "on" : "off"}">${c} ×${n || "—"}</span>`).join("");
      modal.classList.add("open");
    }
    modal.addEventListener("click", (e) => { if (e.target === modal || e.target.classList.contains("modal-close")) modal.classList.remove("open"); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") modal.classList.remove("open"); });
  })();

  /* ---------------- conditions explorer ---------------- */
  (function conditions() {
    const panel = $("#cond-panel"), C = D.conditions;
    let visTask = 0;
    const render = {
      ID() {
        const picks = ["cover_blocks", "hang_mugs", "find_category_outlier", "place_between_references"];
        return `<p class="cond-desc"><b>In-distribution (120 cases).</b> Five reference layouts per task with the task's standard instruction.
          ID episodes also carry the <b>process probes</b>: at predefined checkpoints the controller's own context is branched, tools are disabled,
          and the model is asked which stages are done and which action is admissible next.</p>
          <div class="vis-row">${picks.map((p) => `<figure><img src="static/scenes/${p}__ID1.jpg" loading="lazy"><figcaption><b>${D.tasks.find((t) => t[0] === p)[1]}</b> · ID1</figcaption></figure>`).join("")}</div>`;
      },
      V() {
        const [slug, name, labels] = C.visualTasks[visTask];
        return `<p class="cond-desc"><b>Visual shift (72 cases).</b> Camera pose, illumination or appearance (retextured surfaces, clutter) change; the instruction does not mention it.
          Probes reveal what progress hides: under visual shift progress moves by at most 1.5 points while capability scores drop by up to 16.5.</p>
          <div class="mini-chips">${C.visualTasks.map((t, i) => `<button data-i="${i}" class="${i === visTask ? "active" : ""}">${t[1]}</button>`).join("")}</div>
          <div class="vis-row">
            <figure><img src="static/scenes/${slug}__ID1.jpg"><figcaption><b>ID reference</b></figcaption></figure>
            ${["V1", "V3", "V5"].map((v, k) => `<figure><img src="static/scenes/${slug}__${v}.jpg"><figcaption><b>Visual ${k + 1}</b> · ${labels[k]}</figcaption></figure>`).join("")}
          </div>`;
      },
      S() {
        return `<p class="cond-desc"><b>Semantic shift (72 cases).</b> The instruction is rephrased; the goal, the constraints and the success rule stay the same.
          Semantic rewording acts mainly on planning, which drops for every model.</p>
          <div class="instr"><div class="instr-row"><b>ID</b><p>${C.semantic.id}</p></div>
          ${C.semantic.variants.map((v, i) => `<div class="instr-row s"><b>S${i + 1}</b><p>${v}</p></div>`).join("")}</div>
          <p class="note">Task: ${C.semantic.task}.</p>`;
      },
      B() {
        return `<p class="cond-desc"><b>Behavioral shift (63 cases).</b> What the task requires changes — a rule or order, what the scene contains, or the physics —
          while the task's own success check stays meaningful.</p>
          <div class="beh">${C.behavioral.map(([t, n, d]) => `<div><b>${n}</b><h5>${t}</h5><p>${d}</p></div>`).join("")}</div>`;
      },
      REC() {
        const max = Math.max(...C.recovery.map((r) => r[1]));
        return `<p class="cond-desc"><b>Failure recovery (64 cases).</b> A recorded failed demonstration is replayed — the model observes but cannot act — and the model
          takes over at the failure endpoint with the same instruction and tools, without a failure label. A replay counts only if the takeover state matches the recording.</p>
          <div class="bars">${C.recovery.map(([t, n]) => `<div class="bar-row"><span>${t}</span><div class="bar-track"><div class="bar-fill" data-w="${(100 * n) / max}" style="background:linear-gradient(90deg,#b4443f,#e08a6d)"></div></div><span class="v">${n}</span></div>`).join("")}</div>
          <p class="note">Failure types of the 64 replayed recordings. All models recover part of a missing step; wrong-sequence failures, which require undoing earlier work, stay near zero.</p>`;
      },
    };
    function show(cond) {
      panel.style.animation = "none"; void panel.offsetWidth; panel.style.animation = "";
      panel.innerHTML = render[cond]();
      $$(".mini-chips button", panel).forEach((b) => b.addEventListener("click", () => { visTask = +b.dataset.i; show("V"); }));
      requestAnimationFrame(() => $$(".bar-fill", panel).forEach((f) => (f.style.width = f.dataset.w + "%")));
    }
    $$("#cond-tabs .cond-tab").forEach((b) => b.addEventListener("click", () => {
      $$("#cond-tabs .cond-tab").forEach((x) => x.classList.toggle("active", x === b));
      show(b.dataset.cond);
    }));
    show("ID");
  })();

  /* ---------------- protocol flow ---------------- */
  (function flow() {
    const steps = $$("#flow .flow-step"), line = $("#flow .flow-line span");
    let k = 0;
    function tick() {
      steps.forEach((s, i) => s.classList.toggle("on", i <= k));
      line.style.width = (k / (steps.length - 1)) * 100 + "%";
      k = (k + 1) % (steps.length + 1);
      if (k === steps.length) setTimeout(() => { k = 0; tick(); }, 2200); else setTimeout(tick, 1100);
    }
    onVisible($("#flow"), () => (reduce ? steps.forEach((s) => s.classList.add("on")) : tick()));
  })();

  /* ---------------- leaderboard ---------------- */
  (function leaderboard() {
    const host = $("#leaderboard"), seg = $("#lb-metric");
    const metrics = [["Overall", (b) => b.Overall], ["VQA", (b) => b.VQA]];
    ["ID", "V", "S", "B", "REC"].forEach((c) => { metrics.push([`${c} P`, (b) => b[c][0]]); metrics.push([`${c} SR`, (b) => b[c][1]]); });
    seg.innerHTML = metrics.map(([n], i) => `<button data-i="${i}" class="${i === 0 ? "active" : ""}">${n}</button>`).join("");
    const narrow = matchMedia("(max-width: 720px)").matches;   // phones: names above the bars
    const W = narrow ? 340 : 900, rowH = narrow ? 52 : 46, left = narrow ? 0 : 190, right = narrow ? 46 : 60, H = D.models.length * rowH + 20;
    const by = narrow ? 22 : 10, bh = narrow ? 18 : 24;
    let svg, bars = {};
    function draw(mi, animate) {
      const f = metrics[mi][1];
      const vals = D.models.map((m) => [m, f(D.board[m.id])]).sort((a, b) => b[1] - a[1]);
      const max = Math.max(100, ...vals.map((v) => v[1]));
      if (!svg) {
        svg = svgRoot(host, W, H);
        for (let g = 0; g <= 100; g += 25) {
          const x = left + ((W - left - right) * g) / max;
          svgEl("line", { x1: x, x2: x, y1: 0, y2: H - 18, stroke: "#eef2f7" }, svg);
          svgEl("text", { x, y: H - 2, "text-anchor": "middle", "font-size": 11, fill: "#94a3b8" }, svg).textContent = g;
        }
        D.models.forEach((m) => {
          const g = svgEl("g", { style: "transition: transform .7s cubic-bezier(.2,.8,.2,1)" }, svg);
          if (narrow) svgEl("text", { x: 0, y: 15, "font-size": 13, "font-weight": 600, fill: "#0f172a" }, g).textContent = m.name;
          else svgEl("text", { x: left - 14, y: 27, "text-anchor": "end", "font-size": 14, "font-weight": 600, fill: "#0f172a" }, g).textContent = m.name;
          svgEl("rect", { x: left, y: by, width: W - left - right, height: bh, rx: bh / 2, fill: "#f1f5f9" }, g);
          const r = svgEl("rect", { x: left, y: by, width: 0, height: bh, rx: bh / 2, fill: m.color, style: "transition: width 1s cubic-bezier(.2,.8,.2,1)" }, g);
          const t = svgEl("text", { x: left + 8, y: by + bh / 2 + 4.5, "font-size": 13, "font-weight": 700, fill: "#0f172a", style: "transition: x 1s cubic-bezier(.2,.8,.2,1)" }, g);
          bars[m.id] = { g, r, t };
        });
      }
      vals.forEach(([m, v], rank) => {
        const b = bars[m.id], wpx = ((W - left - right) * v) / max;
        b.g.style.transform = `translateY(${rank * rowH}px)`;
        const set = () => { b.r.setAttribute("width", wpx); b.t.setAttribute("x", left + wpx + 8); b.t.textContent = v.toFixed(1); };
        animate ? requestAnimationFrame(set) : set();
      });
    }
    seg.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      $$("button", seg).forEach((x) => x.classList.toggle("active", x === b));
      draw(+b.dataset.i, true);
    });
    onVisible(host, () => { draw(0, false); D.models.forEach((m) => bars[m.id].r.setAttribute("width", 0)); requestAnimationFrame(() => setTimeout(() => draw(0, true), 50)); });
  })();

  /* ---------------- radar ---------------- */
  (function radar() {
    const host = $("#radar"), legend = $("#radar-legend");
    const S = 460, cx = S / 2, cy = S / 2 + 6, R = 160, A = D.radarAxes, n = A.length;
    const svg = svgRoot(host, S, S + 10);
    const ang = (i) => -Math.PI / 2 + (2 * Math.PI * i) / n;
    const pt = (i, v) => [cx + Math.cos(ang(i)) * R * v / 100, cy + Math.sin(ang(i)) * R * v / 100];
    [20, 40, 60, 80, 100].forEach((lv) => svgEl("polygon", { points: A.map((_, i) => pt(i, lv).join(",")).join(" "), fill: lv === 100 ? "#f8fafc" : "none", stroke: "#e2e8f0" }, svg));
    A.forEach((a, i) => {
      const [x, y] = pt(i, 100), [lx, ly] = pt(i, 118);
      svgEl("line", { x1: cx, y1: cy, x2: x, y2: y, stroke: "#e2e8f0" }, svg);
      const t = svgEl("text", { x: lx, y: ly + 4, "text-anchor": Math.abs(lx - cx) < 10 ? "middle" : lx > cx ? "start" : "end", "font-size": 12.5, "font-weight": 600, fill: i < 3 ? "#2f6fb5" : "#7c5cc4" }, svg);
      t.textContent = a;
    });
    const polys = {};
    D.models.slice().reverse().forEach((m) => {
      const g = svgEl("g", { style: `transform-origin:${cx}px ${cy}px; transform: scale(0); transition: transform 1.1s cubic-bezier(.2,.8,.2,1), opacity .3s` }, svg);
      svgEl("polygon", { points: D.radar[m.id].map((v, i) => pt(i, v).join(",")).join(" "), fill: m.color, "fill-opacity": m.id === "sol" ? 0.12 : 0.06, stroke: m.color, "stroke-width": m.id === "sol" ? 2.6 : 1.8 }, g);
      D.radar[m.id].forEach((v, i) => {
        const [x, y] = pt(i, v);
        const c = svgEl("circle", { cx: x, cy: y, r: 4, fill: m.color, stroke: "#fff", "stroke-width": 1.5, style: "cursor:pointer" }, g);
        c.addEventListener("mousemove", (e) => showTip(e, `<b>${m.name}</b><br>${A[i]}: ${v}`));
        c.addEventListener("mouseleave", hideTip);
      });
      polys[m.id] = g;
    });
    legend.innerHTML = D.models.map((m) => `<button data-id="${m.id}"><i style="background:${m.color}"></i>${m.name}</button>`).join("");
    legend.addEventListener("click", (e) => {
      const b = e.target.closest("button"); if (!b) return;
      b.classList.toggle("off"); polys[b.dataset.id].style.opacity = b.classList.contains("off") ? 0 : 1;
    });
    onVisible(host, () => D.models.forEach((m, i) => setTimeout(() => (polys[m.id].style.transform = "scale(1)"), i * 160)));
  })();

  /* ---------------- dumbbell charts ---------------- */
  function dumbbell(host, rows, aLabel, bLabel, aColor, bColor, max = 100) {
    const narrow = matchMedia("(max-width: 720px)").matches;
    const W = narrow ? 410 : 560, rowH = 44, left = narrow ? 134 : 150, right = narrow ? 20 : 30, top = 34, H = rows.length * rowH + top + 18;
    const svg = svgRoot(host, W, H), x = (v) => left + ((W - left - right) * v) / max;
    for (let g = 0; g <= max; g += 25) {
      svgEl("line", { x1: x(g), x2: x(g), y1: top - 8, y2: H - 18, stroke: "#eef2f7" }, svg);
      svgEl("text", { x: x(g), y: H - 2, "text-anchor": "middle", "font-size": 11, fill: "#94a3b8" }, svg).textContent = g;
    }
    [[aLabel, aColor, narrow ? 0 : left], [bLabel, bColor, narrow ? 190 : left + 180]].forEach(([t, c, lx]) => {
      svgEl("circle", { cx: lx + 6, cy: 12, r: 6, fill: c }, svg);
      svgEl("text", { x: lx + 18, y: 16, "font-size": 12.5, fill: "#475569", "font-weight": 600 }, svg).textContent = t;
    });
    const anim = [];
    rows.forEach(([m, a, b], i) => {
      const y = top + i * rowH + 18;
      svgEl("text", { x: left - 14, y: y + 5, "text-anchor": "end", "font-size": narrow ? 12 : 13.5, "font-weight": 600, fill: m.color === "#9aa1ab" ? "#64748b" : m.color }, svg).textContent = m.name;
      const line = svgEl("line", { x1: x(b), x2: x(b), y1: y, y2: y, stroke: "#cbd5e1", "stroke-width": 6, "stroke-linecap": "round" }, svg);
      const cb = svgEl("circle", { cx: x(b), cy: y, r: 8, fill: bColor }, svg);
      const ca = svgEl("circle", { cx: x(b), cy: y, r: 8, fill: aColor }, svg);
      const ta = svgEl("text", { x: x(a), y: y - 13, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#0f172a", opacity: 0 }, svg);
      const tb = svgEl("text", { x: x(b), y: y - 13, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#0f172a", opacity: 0 }, svg);
      ta.textContent = a; tb.textContent = b;
      anim.push(() => {
        [line, ca].forEach((n) => (n.style.transition = "all 1.1s cubic-bezier(.2,.8,.2,1)"));
        line.setAttribute("x2", x(a)); ca.setAttribute("cx", x(a));
        setTimeout(() => { ta.style.transition = tb.style.transition = "opacity .4s"; ta.setAttribute("opacity", 1); tb.setAttribute("opacity", 1); }, 700);
      });
      void cb;
    });
    onVisible(host, () => anim.forEach((f, i) => setTimeout(f, i * 120)));
  }
  dumbbell($("#dumbbell"), D.models.map((m) => [m, D.idVqa[m.id], D.board[m.id].ID[0]]), "Probe accuracy (ID VQA)", "Task progress (ID P)", "#7c5cc4", "#e0703c");
  dumbbell($("#pointing"), D.models.map((m) => [m, D.pointing[m.id][0], D.pointing[m.id][1]]), "2D pointing score", "3D center within 2 cm (%)", "#7c5cc4", "#e0703c");

  /* ---------------- harness evolution ---------------- */
  (function evolution() {
    const host = $("#evolution"), seg = $("#evo-metric"), legend = $("#evo-legend"), E = D.evolution;
    const ids = ["sol", "ds", "mm"], W = 900, H = 340, L = 54, Rm = 120, T = 20, B = 40;
    let metric = "P";
    const hidden = new Set();
    function draw() {
      const svg = svgRoot(host, W, H), max = metric === "P" ? 40 : 35;
      const x = (i) => L + ((W - L - Rm) * i) / (E.versions.length - 1), y = (v) => T + (H - T - B) * (1 - v / max);
      for (let g = 0; g <= max; g += 5) {
        svgEl("line", { x1: L, x2: W - Rm, y1: y(g), y2: y(g), stroke: "#eef2f7" }, svg);
        svgEl("text", { x: L - 10, y: y(g) + 4, "text-anchor": "end", "font-size": 11, fill: "#94a3b8" }, svg).textContent = g;
      }
      E.versions.forEach((v, i) => {
        const t = svgEl("text", { x: x(i), y: H - 14, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: i === 5 ? "#2e7d4f" : "#334155" }, svg);
        t.innerHTML = `H<tspan font-size="10" dy="3">${i}</tspan>`;
      });
      svgEl("text", { x: 14, y: T + (H - T - B) / 2, "font-size": 11, fill: "#64748b", "text-anchor": "middle", transform: `rotate(-90 14 ${T + (H - T - B) / 2})` }, svg).textContent = metric === "P" ? "task progress (P)" : "success rate (%)";
      const ref = metric === "P" ? 35.9 : 28.8;   // GPT-6 Astra as executor (RoboDojo leaderboard, Table 6)
      svgEl("line", { x1: L, x2: W - Rm, y1: y(ref), y2: y(ref), stroke: "#94a3b8", "stroke-dasharray": "6 6" }, svg);
      svgEl("text", { x: L + 8, y: y(ref) - 7, "font-size": 11.5, fill: "#64748b" }, svg).textContent =
        `GPT-6 Astra as executor ${ref}${metric === "SR" ? "%" : ""}`;
      ids.forEach((id, k) => {
        if (hidden.has(id)) return;
        const m = model[id], vals = E[id][metric];
        // Lineage: H0 → H1 → H2 → H3 → H5 is the kept path; H4 is a dead-end branch off H3.
        const pathOf = (idx) => idx.map((i, j) => `${j ? "L" : "M"}${x(i)},${y(vals[i])}`).join(" ");
        const sw = id === "sol" ? 3.2 : 2.6;
        const branch = svgEl("path", { d: pathOf([3, 4]), fill: "none", stroke: m.color, "stroke-width": sw - 1, "stroke-dasharray": "5 6", opacity: 0, style: `transition: opacity .5s ${1.2 + k * 0.25}s` }, svg);
        requestAnimationFrame(() => branch.setAttribute("opacity", 0.45));
        const p = svgEl("path", { d: pathOf([0, 1, 2, 3, 5]), fill: "none", stroke: m.color, "stroke-width": sw, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
        const len = p.getTotalLength();
        p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.getBoundingClientRect();
        p.style.transition = `stroke-dashoffset 1.6s ease ${k * 0.25}s`;
        requestAnimationFrame(() => (p.style.strokeDashoffset = 0));
        vals.forEach((v, i) => {
          const c = svgEl("circle", { cx: x(i), cy: y(v), r: i === 5 ? 6 : 4.5, fill: "#fff", stroke: m.color, "stroke-width": 2.5, opacity: 0, "data-o": i === 4 ? 0.55 : 1, style: `transition: opacity .3s ${0.25 * k + 0.25 * i}s; cursor:pointer` }, svg);
          requestAnimationFrame(() => c.setAttribute("opacity", c.dataset.o));
          c.addEventListener("mousemove", (e) => showTip(e, `<b>${m.name}</b> · ${E.versions[i]}<br>P ${E[id].P[i]} · SR ${E[id].SR[i]}%`));
          c.addEventListener("mouseleave", hideTip);
        });
        const last = vals[vals.length - 1];
        const lab = svgEl("text", { x: x(5) + 14, y: y(last) + 5 + (id === "mm" ? 9 : id === "ds" ? -5 : 0), "font-size": 14, "font-weight": 800, fill: m.color, opacity: 0, style: "transition: opacity .5s 1.6s" }, svg);
        lab.textContent = `${last}${metric === "SR" ? "%" : ""}`;
        requestAnimationFrame(() => lab.setAttribute("opacity", 1));
      });
      // H4 is a dead end; H5 revises H3
      const top4 = Math.max(...ids.filter((i) => !hidden.has(i)).map((i) => E[i][metric][4]), 0);
      const note = svgEl("text", { x: x(4) + 12, y: y(top4) + 4, "text-anchor": "start", "font-size": 11, fill: "#b4443f" }, svg);
      note.textContent = "dead end";
      const n2 = svgEl("text", { x: (x(3) + x(5)) / 2, y: T + 14, "text-anchor": "middle", "font-size": 11.5, fill: "#2e7d4f", "font-weight": 600 }, svg);
      n2.textContent = "H5 revises H3 (H4 discarded)";
    }
    legend.innerHTML = ids.map((id) => `<button data-id="${id}"><i style="background:${model[id].color}"></i>${model[id].name}</button>`).join("");
    legend.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; b.classList.toggle("off"); hidden[b.classList.contains("off") ? "add" : "delete"](b.dataset.id); draw(); });
    seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b) return; $$("button", seg).forEach((x) => x.classList.toggle("active", x === b)); metric = b.dataset.m; draw(); });
    onVisible(host, draw);
  })();

  /* ---------------- revision timeline ---------------- */
  $("#timeline").innerHTML = D.revisions.map((r, i) => `<div class="tl ${r.v === "H5" ? "best" : ""}">
      <div class="v">${r.v}<small>from ${r.parent}</small></div>
      <div class="b">✗ ${r.bottleneck}</div><div class="c">→ ${r.change}</div>
      <div class="note">Sol P ${D.evolution.sol.P[i + 1]} · SR ${D.evolution.sol.SR[i + 1]}%</div></div>`).join("");

  /* ---------------- transfer ---------------- */
  (function transfer() {
    const narrow = matchMedia("(max-width: 720px)").matches;
    const host = $("#transfer"), ids = ["sol", "ds", "mm"], W = narrow ? 420 : 560, rowH = 100, L = narrow ? 140 : 150, Rm = 70, T = 34, H = ids.length * rowH + T;
    const svg = svgRoot(host, W, H), x = (v) => L + ((W - L - Rm) * v) / 60;
    [["H₀", "#cbd5e1", L], ["H₅", "#3fa06a", L + 70]].forEach(([t, c, lx]) => {
      svgEl("rect", { x: lx, y: 4, width: 14, height: 14, rx: 3, fill: c }, svg);
      svgEl("text", { x: lx + 20, y: 16, "font-size": 12.5, "font-weight": 600, fill: "#475569" }, svg).textContent = t;
    });
    const fills = [];
    ids.forEach((id, k) => {
      const y = T + k * rowH, m = model[id];
      svgEl("text", { x: L - 14, y: y + 30, "text-anchor": "end", "font-size": narrow ? 12 : 13.5, "font-weight": 600, fill: m.color }, svg).textContent = m.name;
      const gain = (D.transfer[id].H5[0] - D.transfer[id].H0[0]).toFixed(1);
      const g = svgEl("text", { x: L - 14, y: y + 50, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "#2e7d4f", opacity: 0, style: "transition: opacity .4s 1.1s" }, svg);
      g.textContent = `+${gain} P`;
      fills.push(() => g.setAttribute("opacity", 1));
      [["H0", "#cbd5e1", 0], ["H5", "#3fa06a", 32]].forEach(([h, c, dy]) => {
        const [p, sr] = D.transfer[id][h];
        const r = svgEl("rect", { x: L, y: y + dy + 6, width: 0, height: 24, rx: 6, fill: c, style: "transition: width 1.1s cubic-bezier(.2,.8,.2,1)" }, svg);
        const t = svgEl("text", { x: x(p) + 8, y: y + dy + 23, "font-size": 12.5, "font-weight": 700, fill: h === "H5" ? "#2e7d4f" : "#64748b", opacity: 0, style: "transition: opacity .4s .9s" }, svg);
        t.textContent = `${p} (SR ${sr}%)`;
        fills.push(() => { r.setAttribute("width", x(p) - L); t.setAttribute("opacity", 1); });
      });
    });
    onVisible(host, () => fills.forEach((f, i) => setTimeout(f, i * 90)));
  })();

  /* ---------------- baselines ---------------- */
  (function baselines() {
    const narrow = matchMedia("(max-width: 720px)").matches;
    const host = $("#baselines"), rows = D.baselines, W = narrow ? 420 : 560, rowH = 25, L = narrow ? 182 : 188, Rm = 50, H = rows.length * rowH + 10;
    const svg = svgRoot(host, W, H), x = (v) => L + ((W - L - Rm) * v) / 40;
    const col = { Ours: "#2f6fb5", VLA: "#e0a060", WAM: "#3fa69a", VLM: "#94a3b8" };
    const fills = [];
    rows.forEach(([name, type, p], i) => {
      const y = i * rowH + 4, ours = type === "Ours";
      if (ours) svgEl("rect", { x: 0, y: y - 2, width: W, height: rowH - 2, rx: 6, fill: "#eef5ff" }, svg);
      svgEl("text", { x: L - 10, y: y + 15, "text-anchor": "end", "font-size": 12.5, "font-weight": ours ? 700 : 500, fill: "#0f172a" }, svg).textContent = name;
      svgEl("text", { x: 6, y: y + 15, "font-size": 10.5, "font-weight": 700, fill: col[type] }, svg).textContent = type;
      const r = svgEl("rect", { x: L, y: y + 3, width: 0, height: 15, rx: 4, fill: col[type], style: "transition: width 1s cubic-bezier(.2,.8,.2,1)" }, svg);
      const t = svgEl("text", { x: x(p) + 6, y: y + 15, "font-size": 12, "font-weight": 700, fill: "#334155", opacity: 0, style: "transition: opacity .4s .8s" }, svg);
      t.textContent = p.toFixed(1);
      fills.push(() => { r.setAttribute("width", Math.max(1, x(p) - L)); t.setAttribute("opacity", 1); });
    });
    onVisible(host, () => fills.forEach((f, i) => setTimeout(f, i * 50)));
  })();

  /* ---------------- evaluator loop highlight ---------------- */
  (function loop() {
    const nodes = $$("#loop .loop-node");
    const order = [0, 1, 2, 3, 4, 5];
    let k = 0;
    function tick() { nodes.forEach((n) => n.classList.toggle("on", +n.dataset.i === order[k])); k = (k + 1) % order.length; }
    onVisible($("#loop"), () => { tick(); if (!reduce) setInterval(tick, 1500); });
  })();

  /* ---------------- synced compare videos ---------------- */
  (function compare() {
    const vids = $$("video[data-sync]"), btn = $("#sync-play");
    btn.addEventListener("click", () => {
      const playing = !vids[0].paused;
      vids.forEach((v) => { if (playing) v.pause(); else { v.currentTime = 0; v.play().catch(() => {}); } });
      btn.textContent = playing ? "▶ Play both" : "❚❚ Pause";
    });
    onVisible($(".compare"), () => { vids.forEach((v) => v.play().catch(() => {})); btn.textContent = "❚❚ Pause"; }, 0.5);
  })();

  /* ---------------- terminal typing ---------------- */
  (function terminal() {
    const body = $("#term-body");
    const script = [
      ["c", "# check a model: text, one image, one forced tool call"],
      ["p", "e2rua models check --model my-vlm"],
      ["o", "my-vlm: text ok · image ok · tool_call ok → ready"],
      ["c", "# run the 391 cases on two GPUs"],
      ["p", "e2rua bench run --model my-vlm --gpus 0,1 --lanes-per-gpu 3"],
      ["o", "queued 391 new cases; 6 lanes on GPUs [0, 1]"],
      ["c", "# post-episode probes, then the board"],
      ["p", "e2rua bench probes --model my-vlm"],
      ["p", "e2rua bench score --model my-vlm --version my-board"],
      ["o", "results/boards/my-board/board.md"],
      ["c", "# evolve the harness with the agentic evaluator"],
      ["p", "e2rua evaluator --config configs/evaluator/study-sol-refine.json loop"],
    ];
    let out = "";
    async function type() {
      for (const [k, line] of script) {
        if (k === "p") {
          out += `<span class="p">$</span> `;
          for (let i = 1; i <= line.length; i++) { body.innerHTML = out + line.slice(0, i) + '<span class="cursor"></span>'; await new Promise((r) => setTimeout(r, reduce ? 0 : 22)); }
          out += line + "\n";
        } else {
          out += `<span class="${k}">${line}</span>\n`;
          body.innerHTML = out + '<span class="cursor"></span>';
          await new Promise((r) => setTimeout(r, reduce ? 0 : 260));
        }
      }
    }
    onVisible($("#terminal"), type, 0.4);
  })();

  /* ---------------- copy buttons ---------------- */
  $$(".copy").forEach((b) => b.addEventListener("click", async () => {
    const txt = document.getElementById(b.dataset.copy).innerText;
    try { await navigator.clipboard.writeText(txt); b.textContent = "Copied"; } catch { b.textContent = "Select & copy"; }
    setTimeout(() => (b.textContent = "Copy"), 1600);
  }));
})();

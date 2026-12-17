/* ==========================================================================
   FIRMA v0.3.0 Official Website — Interactive Logic
   ========================================================================== */

(function () {
  "use strict";

  const REPO_API =
    "https://api.github.com/repos/abdillah8384/FIRMA-Fast-Optimization-In-Rust-for-Mathematics-and-Algebra-";

  /* ------------------------------------------------------------------------
     1. Theme Toggle (Dark / Light)
     ------------------------------------------------------------------------ */
  const htmlEl = document.documentElement;
  const themeBtn = document.getElementById("theme-toggle");
  const sunIcon = document.getElementById("icon-sun");
  const moonIcon = document.getElementById("icon-moon");

  function applyTheme(theme) {
    const isDark = theme === "dark";
    htmlEl.classList.toggle("dark", isDark);
    htmlEl.classList.toggle("light", !isDark);
    if (sunIcon && moonIcon) {
      sunIcon.style.display = isDark ? "block" : "none";
      moonIcon.style.display = isDark ? "none" : "block";
    }
    try {
      localStorage.setItem("firma-theme", theme);
    } catch (_) {}
  }

  const savedTheme = (() => {
    try {
      return localStorage.getItem("firma-theme");
    } catch (_) {
      return null;
    }
  })();

  applyTheme(
    savedTheme ||
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light")
  );

  if (themeBtn) {
    themeBtn.addEventListener("click", () => {
      applyTheme(htmlEl.classList.contains("dark") ? "light" : "dark");
    });
  }

  /* ------------------------------------------------------------------------
     2. Mobile Navigation Toggle
     ------------------------------------------------------------------------ */
  const mobileBtn = document.getElementById("mobile-toggle");
  const navLinks = document.getElementById("nav-links");
  if (mobileBtn && navLinks) {
    mobileBtn.addEventListener("click", () => {
      navLinks.classList.toggle("open");
    });
    navLinks.querySelectorAll("a").forEach((a) => {
      a.addEventListener("click", () => navLinks.classList.remove("open"));
    });
  }

  /* ------------------------------------------------------------------------
     3. Live GitHub Stars Badge
     ------------------------------------------------------------------------ */
  const starsEl = document.getElementById("gh-stars-count");
  if (starsEl) {
    fetch(REPO_API, { headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.stargazers_count === "number") {
          starsEl.textContent = "★ " + data.stargazers_count;
        }
      })
      .catch(() => {});
  }

  /* ------------------------------------------------------------------------
     4. Copy to Clipboard Helper
     ------------------------------------------------------------------------ */
  function copyText(text, btn) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        const orig = btn.textContent;
        btn.textContent = "Copied!";
        setTimeout(() => {
          btn.textContent = orig;
        }, 1600);
      })
      .catch(() => {});
  }

  document.querySelectorAll("[data-copy-target]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.copyTarget);
      if (target) copyText(target.innerText.trim(), btn);
    });
  });

  document.querySelectorAll("[data-copy-text]").forEach((btn) => {
    btn.addEventListener("click", () => {
      copyText(btn.dataset.copyText, btn);
    });
  });

  /* ------------------------------------------------------------------------
     5. Interactive Hero Code Playground
     ------------------------------------------------------------------------ */
  const HERO_EXAMPLES = {
    transport: {
      filename: "transport.frm",
      code: `// Textbook Transportation Problem (LP)
model Transport

sets
  I = {Seattle, SanDiego}
  J = {NewYork, Chicago, Topeka}

params
  a[I] = {Seattle: 350, SanDiego: 600}            // supply
  b[J] = {NewYork: 325, Chicago: 300, Topeka: 275} // demand
  c[I, J] = 0.09                                  // cost per case

vars
  x[I, J] >= 0

minimize Cost: sum[i in I, j in J] c[i, j] * x[i, j]

subject to
  Supply[i in I]: sum[j in J] x[i, j] <= a[i]
  Demand[j in J]: sum[i in I] x[i, j] >= b[j]

end

solve Transport`,
      output: `$ firmac run transport.frm
[FOSI Auto Solver] problem class LP -> HiGHS (C API)
Status    : Optimal  |  Class : LP  |  Solve : 0.001 s
Objective : 153.675000`,
    },
    twin: {
      filename: "industrial_digital_twin_microgrid.frm",
      code: `// FIRMA v0.3.0 Closed-Loop Digital Twin — Microgrid Dispatch
model IndustrialMicrogridTwin

params
  demand_mw = 85.0    // Live SCADA / Digital Twin telemetry (MW)
  solar_mw  = 18.0    // Live PV inverter telemetry (MW)
  reserve   = 10.0    // Spinning reserve requirement (MW)

vars
  p_gas   >= 10, <= 90
  p_chp   >= 0,  <= 60
  p_batt  >= -20, <= 20
  p_grid  >= 0,  <= 50

minimize OperatingCost:
  42 * p_gas + 35 * p_chp + 5 * p_batt + 68 * p_grid

subject to
  PowerBalance: p_gas + p_chp + p_batt + p_grid + solar_mw >= demand_mw
  ReserveCap:   p_gas + p_chp <= 150 - reserve
  GridImport:   p_grid <= 45

end

solve IndustrialMicrogridTwin`,
      output: `$ firmac twin-sim examples/industrial_digital_twin_microgrid.frm --param demand_mw --nominal 85 --noise 4.0 --steps 12
[DigitalTwin] Hampel+Kalman denoised SNR +11.4 dB | Safety-Box & Slew-Rate Active
Step 12/12 | raw=89.42 MW -> clean=85.31 MW | obj=2412.85 | latency=0.4 ms`,
    },
    robust: {
      filename: "robust_dro_cli.ps1",
      code: `# FIRMA v0.3.0 Exact IR-Level Robust & DRO Reformulations
# No manual algebraic derivation required!

# 1. Bertsimas & Sim Budgeted Robust (preserves LP/MILP)
firmac robust examples/industrial_digital_twin_microgrid.frm \\
  --set budgeted --delta 0.05 --gamma 2.0

# 2. Ben-Tal & Nemirovski Ellipsoidal (exact SOCP via Clarabel/Gurobi)
firmac robust examples/industrial_digital_twin_microgrid.frm \\
  --set ellipsoidal --delta 0.08 --radius 1.5

# 3. Distributionally Robust Chance Constraint (Wasserstein/Cantelli SOCP)
firmac robust examples/industrial_digital_twin_microgrid.frm \\
  --set dro --delta 0.05 --epsilon 0.05`,
      output: `[ROBUST] Reformulated nominal LP -> Ellipsoidal SOCP (Omega = 1.50)
[FOSI Auto Solver] problem class SOCP -> Clarabel.rs (Native Rust)
Status    : Optimal  |  SOC Cones : 3  |  Solve : 0.002 s`,
    },
    acopf: {
      filename: "case14_acopf.frm",
      code: `// AC Optimal Power Flow (NLP) — Batched Template AD -> Ipopt C-API
model ACOPF_IEEE14

sets
  B = 1..14
  G = 1..5
  L = 1..20

vars
  Vm[b in B] in [Vmin[b], Vmax[b]] start 1.0
  Va[b in B] free start 0.0
  Pg[g in G] in [Pmin[g], Pmax[g]]
  Qg[g in G] in [Qmin[g], Qmax[g]]

minimize GenCost:
  sum[g in G] (c2[g] * Pg[g]^2 + c1[g] * Pg[g] + c0[g])

subject to
  PfDef[l in L]:
    Pf[l] == gff[l]*Vm[f[l]]^2
           + Vm[f[l]]*Vm[t[l]]*(gft[l]*cos(Va[f[l]]-Va[t[l]])
                              + bft[l]*sin(Va[f[l]]-Va[t[l]]))
end

solve ACOPF_IEEE14`,
      output: `$ firmac run benchmarks/opf/instances/case14/acopf.frm
[FOSI Auto Solver] problem class NLP -> Ipopt 3.14 (C API, Batched AD)
Status    : Optimal  |  Iterations : 17  |  T_eval : 4.6x faster than GAMS
Objective : 8081.524735`,
    },
    mcp: {
      filename: "serve_and_mcp.ps1",
      code: `# Launch Online Optimization Engine, Web Console & MCP Server
firmac serve --host 127.0.0.1 --port 8080 --api-key my-secret-key

# Grounded AI Compiler Verification (zero LLM hallucinations)
curl -X POST http://127.0.0.1:8080/api/v1/ai/validate \\
  -H "X-API-Key: my-secret-key" \\
  -d '{"source": "model M vars x >= 0 minimize x subject to c: x >= 5 end"}'

# JSON-RPC 2.0 Model Context Protocol (MCP) Endpoint
# Tools: firma_validate, firma_solve, firma_robust_solve, firma_list_solvers
POST http://127.0.0.1:8080/api/v1/mcp`,
      output: `FIRMA v0.3.0 Online Engine listening on http://127.0.0.1:8080/
[MCP 2024-11-05] firma-engine-mcp v0.3.0 ready (4 grounded tools)
[AI/Validate] valid=true | class=LP | vars=1 | constraints=1 | solvers=[HiGHS, Clarabel]`,
    },
  };

  function escapeHtml(s) {
    return s
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function highlightFirma(raw) {
    return escapeHtml(raw)
      .replace(/(\/\/.*|#.*)/g, '<span class="tok-cm">$1</span>')
      .replace(
        /\b(model|sets|params|vars|minimize|maximize|subject to|end|solve|with|sum|in|binary|integer|free|start|include|import|as|plot|stage|follower|firmac|curl|POST)\b/g,
        '<span class="tok-kw">$1</span>'
      )
      .replace(/\b(\d+(\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
  }

  const heroCodeEl = document.getElementById("hero-code");
  const heroOutEl = document.getElementById("hero-output");
  const heroFileEl = document.getElementById("hero-filename");
  const heroCopyBtn = document.getElementById("hero-copy-btn");
  let activeHeroKey = "transport";

  function renderHeroExample(key) {
    const ex = HERO_EXAMPLES[key] || HERO_EXAMPLES.transport;
    activeHeroKey = key;
    if (heroCodeEl) heroCodeEl.innerHTML = highlightFirma(ex.code);
    if (heroOutEl) heroOutEl.textContent = ex.output;
    if (heroFileEl) heroFileEl.textContent = ex.filename;
    document.querySelectorAll(".hero-code-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.example === key);
    });
  }

  document.querySelectorAll(".hero-code-tab").forEach((btn) => {
    btn.addEventListener("click", () => renderHeroExample(btn.dataset.example));
  });

  if (heroCopyBtn) {
    heroCopyBtn.addEventListener("click", () => {
      copyText(HERO_EXAMPLES[activeHeroKey].code, heroCopyBtn);
    });
  }

  renderHeroExample("transport");

  /* ------------------------------------------------------------------------
     6. 18-Solver Unified FOSI Hub (Filter + Search)
     ------------------------------------------------------------------------ */
  const SOLVERS = [
    {
      id: "Clarabel",
      name: "Clarabel.rs",
      category: "native",
      badge: "Native Rust",
      classes: ["LP", "QP", "SOCP", "SDP"],
      desc: "Interior-point conic solver compiled directly into FIRMA (SDP powered by bundled OpenBLAS/LAPACK).",
    },
    {
      id: "FIRMA_Native",
      name: "FIRMA-Native",
      category: "native",
      badge: "Native Rust",
      classes: ["LP", "MILP"],
      desc: "Dependency-free pure-Rust two-phase simplex and branch-and-bound for lightweight LP/MILP.",
    },
    {
      id: "HiGHS",
      name: "HiGHS 1.13",
      category: "capi",
      badge: "Open-Source C-API",
      classes: ["LP", "MILP", "QP", "MISOCP*"],
      desc: "World-class open-source simplex, IPM & MIP solver called in-process via C API (+ FOSI OA Bridge for MISOCP).",
    },
    {
      id: "Ipopt",
      name: "Ipopt 3.14 + MUMPS",
      category: "capi",
      badge: "Open-Source C-API",
      classes: ["NLP", "QP", "SOCP", "LP"],
      desc: "Large-scale nonlinear interior-point solver fed exact 1st & 2nd derivatives from FIRMA Batched AD.",
    },
    {
      id: "Gurobi",
      name: "Gurobi Optimizer",
      category: "plugin",
      badge: "Dynamic DLL Plugin",
      classes: ["LP", "MILP", "QP", "MIQP", "SOCP", "MISOCP"],
      desc: "Runtime C-API plugin loaded via Rust libloading (zero recompilation; gurobi120.dll / libgurobi.so).",
    },
    {
      id: "CPLEX",
      name: "IBM ILOG CPLEX",
      category: "plugin",
      badge: "Dynamic DLL Plugin",
      classes: ["LP", "MILP", "QP", "MIQP", "SOCP", "MISOCP"],
      desc: "Enterprise linear, mixed-integer, quadratic, and conic solver linked dynamically at runtime.",
    },
    {
      id: "Xpress",
      name: "FICO Xpress",
      category: "plugin",
      badge: "Dynamic DLL Plugin",
      classes: ["LP", "MILP", "QP", "MIQP", "SOCP", "MISOCP", "NLP"],
      desc: "High-performance commercial LP/MIP/NLP optimizer via dynamic shared library discovery.",
    },
    {
      id: "COPT",
      name: "Cardinal Optimizer (COPT)",
      category: "plugin",
      badge: "New v0.3.0 · Plugin",
      classes: ["LP", "MILP", "QP", "MIQP", "SOCP", "MISOCP", "SDP"],
      desc: "Leading-edge LP, MIP, SOCP, and SDP commercial solver loaded dynamically via libloading.",
    },
    {
      id: "MOSEK",
      name: "MOSEK Conic",
      category: "plugin",
      badge: "Dynamic DLL Plugin",
      classes: ["LP", "MILP", "QP", "SOCP", "MISOCP", "SDP"],
      desc: "Premier commercial interior-point conic optimizer for SOCP, MISOCP, and large-scale SDP.",
    },
    {
      id: "KNITRO",
      name: "Artelys KNITRO",
      category: "plugin",
      badge: "Dynamic DLL Plugin",
      classes: ["NLP", "MINLP", "QP"],
      desc: "Commercial nonlinear and mixed-integer nonlinear optimizer with exact FIRMA AD callbacks.",
    },
    {
      id: "CONOPT",
      name: "ARKI CONOPT",
      category: "plugin",
      badge: "New v0.3.0 · Plugin",
      classes: ["NLP"],
      desc: "Generalized reduced-gradient (GRG) large-scale NLP solver widely used in process & power engineering.",
    },
    {
      id: "SCIP",
      name: "SCIP Optimization Suite",
      category: "mp",
      badge: "New v0.3.0 · MP Driver",
      classes: ["LP", "MILP", "QP", "MIQP", "MINLP"],
      desc: "Premier non-commercial MIP & MINLP solver integrated via FIRMA's AMPL-MP-style external driver.",
    },
    {
      id: "CBC",
      name: "COIN-OR CBC",
      category: "mp",
      badge: "New v0.3.0 · MP Driver",
      classes: ["LP", "MILP"],
      desc: "Battle-tested COIN-OR Branch-and-Cut open-source MILP solver auto-discovered on PATH.",
    },
    {
      id: "GLPK",
      name: "GNU GLPK (glpsol)",
      category: "mp",
      badge: "New v0.3.0 · MP Driver",
      classes: ["LP", "MILP"],
      desc: "Lightweight GNU Linear Programming Kit simplex and MIP solver via MP driver.",
    },
    {
      id: "BARON",
      name: "BARON Global MINLP",
      category: "mp",
      badge: "New v0.3.0 · MP Driver",
      classes: ["LP", "MILP", "QP", "MIQP", "NLP", "MINLP"],
      desc: "Deterministic global optimization solver for nonconvex NLP and MINLP problems.",
    },
    {
      id: "SHOT",
      name: "SHOT MINLP",
      category: "mp",
      badge: "New v0.3.0 · MP Driver",
      classes: ["MILP", "MIQP", "MINLP"],
      desc: "Supporting Hyperplane Optimization Toolkit for convex and nonconvex MINLP.",
    },
    {
      id: "Bonmin",
      name: "COIN-OR Bonmin",
      category: "mp",
      badge: "New v0.3.0 · MP Driver",
      classes: ["MILP", "MINLP"],
      desc: "Basic Open-source Nonlinear Mixed Integer programming solver via MP driver.",
    },
    {
      id: "cuOpt",
      name: "NVIDIA cuOpt GPU",
      category: "mp",
      badge: "New v0.3.0 · GPU REST",
      classes: ["LP", "MILP"],
      desc: "GPU-accelerated LP/MILP microservice connected via FIRMA_CUOPT_URL for massive linear models.",
    },
  ];

  const solverGrid = document.getElementById("solver-grid");
  const solverSearch = document.getElementById("solver-search");
  let activeSolverCat = "all";

  function renderSolvers() {
    if (!solverGrid) return;
    const q = (solverSearch ? solverSearch.value : "").trim().toLowerCase();
    const filtered = SOLVERS.filter((s) => {
      const catOk = activeSolverCat === "all" || s.category === activeSolverCat;
      if (!catOk) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q) ||
        s.desc.toLowerCase().includes(q) ||
        s.classes.some((c) => c.toLowerCase().includes(q))
      );
    });

    if (filtered.length === 0) {
      solverGrid.innerHTML =
        '<p style="color:var(--text-muted);grid-column:1/-1;">No solvers match your filter. Try searching for LP, MILP, SOCP, SDP, NLP, MINLP, or GPU.</p>';
      return;
    }

    solverGrid.innerHTML = filtered
      .map(
        (s) => `
      <div class="solver-card">
        <div class="solver-top">
          <span class="solver-name">${s.name}</span>
          <span class="badge ${s.category}">${s.badge}</span>
        </div>
        <p class="solver-desc">${s.desc}</p>
        <div class="class-tags">
          ${s.classes.map((c) => `<span class="class-tag">${c}</span>`).join("")}
        </div>
      </div>`
      )
      .join("");
  }

  document.querySelectorAll(".solver-filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeSolverCat = btn.dataset.cat;
      document
        .querySelectorAll(".solver-filter-btn")
        .forEach((b) => b.classList.toggle("active", b === btn));
      renderSolvers();
    });
  });

  if (solverSearch) {
    solverSearch.addEventListener("input", renderSolvers);
  }
  renderSolvers();

  /* ------------------------------------------------------------------------
     7. Interactive Benchmarks (MPC Manuscript Results)
     ------------------------------------------------------------------------ */
  const BENCHMARKS = {
    eval: {
      subtitle:
        "Derivative evaluation time (T_eval) reported by Ipopt callbacks — lower is faster (normalized speedup vs FIRMA = 1.0×).",
      rows: [
        {
          title: "Large-Scale Nonconvex NLP (10⁴–10⁶ vars, SGM)",
          note: "Up to 9.3× vs GAMS & 4.3× vs JuMP at n = 10⁶",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 22, text: "1.0× (fastest)" },
            { label: "JuMP 1.32", cls: "jump", pct: 72, text: "3.3× slower" },
            { label: "GAMS 37.1", cls: "gams", pct: 100, text: "4.6× slower" },
          ],
        },
        {
          title: "AC-OPF — 67 MATPOWER Networks (4 to 10,000 buses)",
          note: "Up to 4.7× vs GAMS & 8.3× vs JuMP on >3,000-bus grids",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 30, text: "1.0× (fastest)" },
            { label: "GAMS 37.1", cls: "gams", pct: 67, text: "2.2× slower" },
            { label: "JuMP 1.32", cls: "jump", pct: 100, text: "3.3× slower" },
          ],
        },
      ],
    },
    gen: {
      subtitle:
        "Model generation time (T_gen) — FIRMA runs cold in a fresh native Rust process with positional evaluation.",
      rows: [
        {
          title: "LQCP Optimal Control (N = 2000, 4,000,000 variables)",
          note: "Linear scaling ~1.9 µs/variable",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 34, text: "7.57 s (3.0×)" },
            { label: "JuMP 1.32", cls: "jump", pct: 83, text: "18.5 s (+6.6s copy)" },
            { label: "GAMS 37.1", cls: "gams", pct: 100, text: "22.4 s" },
          ],
        },
        {
          title: "Capacitated Facility Location (2,500,000 variables)",
          note: "Zero string-hash lookup during expansion",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 29, text: "0.51 s (3.5×)" },
            { label: "JuMP 1.32", cls: "jump", pct: 71, text: "1.26 s" },
            { label: "GAMS 37.1", cls: "gams", pct: 100, text: "1.78 s" },
          ],
        },
      ],
    },
    total: {
      subtitle:
        "End-to-end wall time (T_gen + T_solve) with identical Ipopt tolerances (1e-8) and verified identical optima.",
      rows: [
        {
          title: "Nonconvex NLP Suite (Rastrigin, Rosenbrock, Dixon-Price, ...)",
          note: "Relative objective diff < 5e-11",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 40, text: "1.0× (fastest)" },
            { label: "JuMP 1.32", cls: "jump", pct: 68, text: "1.7× slower" },
            { label: "GAMS 37.1", cls: "gams", pct: 100, text: "2.5× slower" },
          ],
        },
        {
          title: "AC-OPF (55 Optimal MATPOWER Grids)",
          note: "67/67 status agreement with MATPOWER 8.1",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 48, text: "1.0× (fastest)" },
            { label: "JuMP 1.32", cls: "jump", pct: 67, text: "1.4× slower" },
            { label: "GAMS 37.1", cls: "gams", pct: 100, text: "2.1× slower" },
          ],
        },
        {
          title: "COPS 3.0 Benchmarks (Hanging Chain & Goddard Rocket)",
          note: "Reproduces exact COPS optima (5.0685 & 1.0128)",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 52, text: "1.0× (fastest)" },
            { label: "JuMP 1.32", cls: "jump", pct: 68, text: "1.3× slower" },
            { label: "GAMS 37.1", cls: "gams", pct: 100, text: "1.9× slower" },
          ],
        },
      ],
    },
    memory: {
      subtitle:
        "Peak resident memory on 1,000,000-variable nonlinear optimization benchmarks — Rust SoA tape vs Julia GC heap.",
      rows: [
        {
          title: "Peak Memory Footprint at n = 1,000,000 Variables",
          note: "4.6× lower peak RAM than JuMP on largest NLP instances",
          bars: [
            { label: "FIRMA", cls: "firma", pct: 22, text: "1.0 – 3.0 GB" },
            { label: "JuMP 1.32", cls: "jump", pct: 100, text: "2.8 – 13.9 GB" },
          ],
        },
      ],
    },
  };

  const benchBody = document.getElementById("bench-body");
  const benchSubtitle = document.getElementById("bench-subtitle");

  function renderBenchmark(key) {
    const data = BENCHMARKS[key] || BENCHMARKS.eval;
    if (benchSubtitle) benchSubtitle.textContent = data.subtitle;
    if (!benchBody) return;
    benchBody.innerHTML = data.rows
      .map(
        (r) => `
      <div class="bench-row">
        <div class="bench-row-head">
          <span class="bench-row-title">${r.title}</span>
          <span class="bench-row-note">${r.note}</span>
        </div>
        <div class="bar-group">
          ${r.bars
            .map(
              (b) => `
            <div class="bar-line">
              <span class="bar-label">${b.label}</span>
              <div class="bar-track"><div class="bar-fill ${b.cls}" style="width:${b.pct}%"></div></div>
              <span class="bar-val">${b.text}</span>
            </div>`
            )
            .join("")}
        </div>
      </div>`
      )
      .join("");

    document.querySelectorAll(".bench-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.bench === key);
    });
  }

  document.querySelectorAll(".bench-tab").forEach((btn) => {
    btn.addEventListener("click", () => renderBenchmark(btn.dataset.bench));
  });
  renderBenchmark("eval");

  /* ------------------------------------------------------------------------
     8. Industrial Platform v0.3.0 Interactive Tabs
     ------------------------------------------------------------------------ */
  const PLATFORM_TABS = {
    engine: {
      title: "Online Optimization Engine, Web Console & MCP Server",
      desc: "Launch a pure-Rust HTTP/1.1 REST API & interactive web dashboard with multi-tenant async job queues, versioned model storage, API-key authentication, Grounded AI compiler verification, and a JSON-RPC 2.0 Model Context Protocol (MCP) server.",
      endpoints: [
        ["GET", "/api/v1/health", "Engine telemetry, threads, active twins & jobs"],
        ["GET", "/api/v1/solvers", "Live 18-solver FOSI registry status"],
        ["POST", "/api/v1/solve", "Synchronous nominal or robust solve"],
        ["POST", "/api/v1/jobs", "Async multi-tenant job queue execution"],
        ["POST", "/api/v1/ai/validate", "Grounded AI compiler verification"],
        ["POST", "/api/v1/mcp", "JSON-RPC 2.0 MCP (4 optimization tools)"],
      ],
      snippet: `# Start FIRMA v0.3.0 Online Engine
firmac serve --host 127.0.0.1 --port 8080 --api-key YOUR_KEY

# Open Interactive Web Console
http://127.0.0.1:8080/

# MCP Tools exposed at POST /api/v1/mcp:
#  - firma_validate       (parse + compile + class check)
#  - firma_solve          (solve via auto or named solver)
#  - firma_robust_solve   (Box/Budgeted/Ellipsoidal/Chance/DRO)
#  - firma_list_solvers   (query 18-solver FOSI registry)`,
    },
    twin: {
      title: "Closed-Loop Digital Twin Hub & Signal Denoising",
      desc: "Connect noisy SCADA or IoT sensor streams directly to real-time optimization. FIRMA cascades Hampel outlier rejection with 1D Kalman filtering, hot-patches IR parameters in microseconds, solves, clamps actuators to safety-box & slew-rate limits, falls back to last-safe-setpoints on fault, and pushes via webhook.",
      endpoints: [
        ["POST", "/api/v1/twins", "Register Digital Twin with filters & safety bounds"],
        ["POST", "/api/v1/twins/{id}/telemetry", "Execute closed-loop Sense -> Optimize cycle"],
        ["POST", "/api/v1/denoise", "Hampel, EWMA, Kalman1D, Savitzky-Golay & SNR"],
      ],
      snippet: `# Simulate 12-step closed-loop microgrid dispatch with noisy load
firmac twin-sim examples/industrial_digital_twin_microgrid.frm \\
  --param demand_mw \\
  --nominal 85 \\
  --noise 4.0 \\
  --steps 12

# Pipeline per telemetry step:
# Sense (SCADA) -> Hampel+Kalman Denoise -> IR Hot-Patch
# -> FOSI Solve (<1 ms) -> Safety-Box & Slew Clamp -> Webhook`,
    },
    robust: {
      title: "Exact IR-Level Robust & Distributionally Robust Optimization",
      desc: "Protect decisions against parameter uncertainty without hand-deriving dual counterparts. FIRMA v0.3.0 transforms any nominal .frm model at the Intermediate Representation level into exact Box, Bertsimas–Sim Budgeted, Ben-Tal–Nemirovski Ellipsoidal SOCP, Gaussian Chance, or Wasserstein/Cantelli DRO formulations.",
      endpoints: [
        ["POST", "/api/v1/scenarios", "Monte Carlo, LHS, Bootstrap & K-Medoids reduction"],
        ["POST", "/api/v1/solve", "Pass robust_config for Box/Budgeted/Ellipsoidal/DRO"],
      ],
      snippet: `# Bertsimas & Sim Budgeted Robust Counterpart (LP/MILP)
firmac robust model.frm --set budgeted --delta 0.05 --gamma 2.0

# Ben-Tal & Nemirovski Ellipsoidal Counterpart (exact SOCP)
firmac robust model.frm --set ellipsoidal --delta 0.08 --radius 1.5

# Distributionally Robust Chance Constraint (Cantelli/Wasserstein)
firmac robust model.frm --set dro --delta 0.05 --epsilon 0.05`,
    },
    hpc: {
      title: "HPC Hypercube Sweeps, Cluster Manifests & O(1) Big Data",
      desc: "Scale from a laptop to supercomputers and Kubernetes clusters. Run multi-core Rayon Hypercube scenario sweeps with empirical VaR₉₅/CVaR₉₅ reporting, generate ready-to-submit Slurm/PBS/K8s IndexedJob manifests, and aggregate million-row CSV/TSV/NDJSON datasets in constant O(1) RAM.",
      endpoints: [
        ["POST", "/api/v1/sweep", "Parallel multi-core Hypercube sweep + VaR/CVaR"],
        ["POST", "/api/v1/hpc/manifest", "Generate Slurm / PBS / Kubernetes job YAML"],
      ],
      snippet: `# Parallel multi-core Hypercube scenario sweep
firmac sweep model.frm --scenarios scenarios.json --solver auto

# Generate Slurm or Kubernetes IndexedJob cluster manifests
firmac hpc-manifest model.frm --backend slurm --nodes 4 --cpus 16 --mem-gb 64
firmac hpc-manifest model.frm --backend k8s   --nodes 8 --cpus 8  --mem-gb 32

# Out-of-core O(1)-memory streaming Big Data aggregation
firmac bigdata million_rows.csv --group-by region --cols demand,price`,
    },
  };

  const platTitle = document.getElementById("plat-title");
  const platDesc = document.getElementById("plat-desc");
  const platEndpoints = document.getElementById("plat-endpoints");
  const platCode = document.getElementById("plat-code");
  const platCopy = document.getElementById("plat-copy");
  let activePlatKey = "engine";

  function renderPlatform(key) {
    const p = PLATFORM_TABS[key] || PLATFORM_TABS.engine;
    activePlatKey = key;
    if (platTitle) platTitle.textContent = p.title;
    if (platDesc) platDesc.textContent = p.desc;
    if (platCode) platCode.innerHTML = highlightFirma(p.snippet);
    if (platEndpoints) {
      platEndpoints.innerHTML = p.endpoints
        .map(
          ([method, path, info]) => `
        <li>
          <span class="http-method ${method === "GET" ? "get" : ""}">${method}</span>
          <code>${path}</code>
          <span style="color:var(--text-muted);margin-left:auto;text-align:right;">${info}</span>
        </li>`
        )
        .join("");
    }
    document.querySelectorAll(".plat-tab").forEach((t) => {
      t.classList.toggle("active", t.dataset.plat === key);
    });
  }

  document.querySelectorAll(".plat-tab").forEach((btn) => {
    btn.addEventListener("click", () => renderPlatform(btn.dataset.plat));
  });
  if (platCopy) {
    platCopy.addEventListener("click", () => {
      copyText(PLATFORM_TABS[activePlatKey].snippet, platCopy);
    });
  }
  renderPlatform("engine");
})();

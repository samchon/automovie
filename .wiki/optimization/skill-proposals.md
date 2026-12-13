# Proposed revisions to AGENTS.md and skills

On 2026-12-14 at 01:39 KST the user issued an explicit authority update: tolerances may be adjusted as needed with no sacred cows; keep the universal best-practice principles of the skills, judge outside those by universal engineering and open-source best practices, and propose changes frankly wherever skill rules obstruct the work.

No file under `AGENTS.md` or `.agents/skills/**` has been edited. Each proposal below identifies a concrete rule in the current checkout that caused measured overcomputation, build overhead or unnecessary rigidity during PR #5016, alongside a targeted replacement that preserves universal engineering quality.

## Summary of proposals

| Rule location | Observed friction in PR #5016 | Proposed change |
| --- | --- | --- |
| [primitives/fitting.md](../../.agents/skills/motion/primitives/fitting.md#L3) | Prohibiting warm starts from neighboring keys forces cold starts from distant provisional poses on sequential floor stances and transports, multiplying iterations and local-minimum traps. | Allow closed-form geometric constructors and same-branch warm starts from neighboring keys, requiring independent full-constraint admission on every key. |
| [laws/law-design.md](../../.agents/skills/motion/laws/law-design.md#L31) | Banning every cache or memoization lookup across all stages obstructs preparation-time deduplication of identical immutable rigs, colliders and repeated support keys (`planSupport`, `prepareHumanKeyedSupport`). | Keep sampling (`timeFn(t)`) strictly pure, read-only and order-independent (`ozz-animation`, `three.js` PR #7312), while permitting deterministic value-keyed deduplication within preparation. |
| [development/convention.md](../../.agents/skills/development/convention.md#L57) | Requiring whole verbatim ports of robotics algorithms ("invent no solver or heuristic") drove wholesale adoption of 39-DOF TrajOpt SQP and 0.1 mm tolerances where closed-form video kinematics suffices. | Cite and adopt standard permissive OSS and papers while explicitly encouraging simplification of solver scope, precision and iteration budgets to film-scale kinematics. |
| [development/convention.md](../../.agents/skills/development/convention.md#L19) | One-declaration-per-file in `src/internal/` expanded `packages/motions/src` to 11,873+ production files (30,328+ workspace files), driving 84–91% Vitest transform overhead in CLI/Ingest, 37% transform+import in Motions and `ttsc` watch stalls. | Allow cohesive package-private helpers, constants and internal types of one algorithm to share a module file while keeping public SDK contracts organized by topic. |
| [AGENTS.md](../../AGENTS.md) and [primitives/evaluation.md](../../.agents/skills/motion/primitives/evaluation.md#L7) | Blanket tolerance lock froze TrajOpt robotics sub-millimetre internal tolerances (`0.1–0.5 mm`) despite `evaluation.md:7` already declaring `AutoMovieEngineFilmTolerance` (`1–10 mm`) as the film bound. | Distinguish visual quality bounds from internal solver stopping tolerances; require internal solvers to target `AutoMovieEngineFilmTolerance` (`REFINEMENT = 1 mm`, `RIGID = 2 mm`, `SITE = 5 mm`, `SELF = 10 mm`) and record any tolerance change with visual justification in the commit body. |
| [development/convention.md](../../.agents/skills/development/convention.md#L79) | Prohibiting ephemeral diagnostic scripts complicates multi-shard CI artifact reconciliation and profile attribution across 1,000+ rows. | Keep the repository strictly TypeScript-only with zero committed or untracked scratch files, while allowing ephemeral in-memory Node/TypeScript diagnostics outside tracked paths. |

## Detailed rationale

### 1. Warm starts vs cold starts at sequential keys (`primitives/fitting.md:3`)

Current wording states: "Fit each key and each candidate from its own inputs, including its entry state. Never start a fit from another key's or candidate's solution."

In sequential floor exercises (plank, push-up, side plank, inchworm) and multi-phase transfers, neighboring keys share contact branches and most joint angles. Standard nonlinear optimization practice (Nocedal and Wright 2006, Ch. 17; TrajOpt `23335de0`; Clarabel/OSQP warm starts) uses either a closed-form geometric construction or the adjacent admitted pose as a warm start, then verifies feasibility independently against all constraints. Replacing the prohibition with independent constraint admission removes cold-start local minima without sacrificing determinism or hiding branch errors.

### 2. Pure sampling vs preparation-time deduplication (`laws/law-design.md:31`)

Current wording states: "It looks up no value to learn whether it is already computed. It keeps no cache outside its prepared result, however the cache is stored, keyed or passed."

The universal best practice is pure, stateless, order-independent playback (`timeFn(t)` never mutates shared state, never triggers lazy builds, and returns identical poses under forward, reverse and shuffled reads, matching `ozz-animation` const runtime structures and `three.js` PR #7312). During preparation, however, repeated identical stances (push-up cycles), shared rigid contact frames and immutable collider geometry naturally benefit from deterministic value-keyed deduplication inside the preparation call. Narrowing the prohibition to sampling and cross-call hidden mutable caches preserves deterministic replay while removing redundant preparation solves.

### 3. Right-sizing OSS ports for film kinematics (`development/convention.md:57`)

Current wording states: "Port each numerical, geometric, physical or motion algorithm whole, including its precomputed tables, from its paper or from MIT, BSD, Apache-2.0, zlib or ISC source. ... Invent no solver or heuristic."

Porting robotics solvers whole introduced industrial precision machinery (39-DOF trust-region SQP with 5 penalty stages, 100-iteration interior-point subproblems, unbounded Levenberg-Marquardt descent) into ordinary film actions where 1-DOF rigid plane alignment plus analytical two-bone IK (`ozz-animation` `IKTwoBoneJob`) resolves the pose in microseconds. The rule should retain permissive-license hygiene and primary-source citations while explicitly directing authors to choose the simplest geometrically exact film-scale method before adopting general numerical optimization.

### 4. Module granularity in `src/internal/` (`development/convention.md:19`)

Current wording states: "Declare package-private code as plain functions, constants and types, one declaration per file."

Across PR #5016, Vitest CI logs (`48485366953`, `49102592244`) and local rebaselines recorded extreme module-graph overhead from tens of thousands of tiny single-declaration files (91% transform time in Ingest, 84% in CLI, 27% transform plus 10% import in Motions, and repeated `ttsc` watch hangs). Grouping tightly coupled internal helpers, types and constants of a single algorithm into one file (for example, keeping a solver's private structs and helper routines together) preserves clean public boundaries while cutting compile, bundle and test-startup latency across every package.

### 5. Aligning internal solver tolerances to film bounds (`AGENTS.md`, `primitives/evaluation.md:7`)

`primitives/evaluation.md:7` already states: "Take every stop, admission and search bound from `AutoMovieEngineFilmTolerance`, the bounds the motion audit reads. Refine a position or an angle no finer than its refinement resolution." In contrast, `body-fit` hard-coded `cntTolerance = 0.1 mm`, `HUMAN_BODY_FIT_BAND = 0.25 mm` and `HUMAN_BODY_FIT_TOLERANCE = 0.5 mm`, which are 2× to 20× tighter than `AutoMovieEngineFilmTolerance` (`REFINEMENT = 1.0 mm`, `RIGID = 2.0 mm`, `SITE = 5.0 mm`, `SELF = 10.0 mm`).

Clarifying that internal solver stopping tolerances should match `AutoMovieEngineFilmTolerance` (while keeping visible quality gates, contact-slip limits, joint-ROM bounds and natural motion checks intact) removes wasted tail iterations chasing sub-pixel residuals invisible at camera resolution.

### 6. Ephemeral diagnostic tooling (`development/convention.md:79`)

Keep the universal hygiene rule that no non-TypeScript code and no scratch, log or temporary file ever enters the repository. Explicitly permitting ephemeral in-memory Node/TypeScript diagnostics for CI artifact comparison and profiling removes friction during performance engineering without polluting the checkout.

# Proposed revisions to AGENTS.md and skills

On 2026-12-14 at 01:39 KST the user issued an explicit authority update: tolerances may be adjusted as needed with no sacred cows; keep the universal best-practice principles of the skills, judge outside those by universal engineering and open-source best practices, and propose changes frankly wherever skill rules obstruct the work.

On 2026-12-14 at 01:47 KST the user reviewed the six initial proposals and approved five (warm starts, preparation-time value deduplication, film-scale solver tolerances, film-scale OSS adaptation and ephemeral in-memory diagnostics) while explicitly rejecting relaxation of the one-declaration-per-file rule (`convention.md:19`, item 5 in the user summary), which remains strictly enforced. At 01:53 KST the user also approved proposal 7 (permitting re-entrancy-guarded overwritten scratch workspaces while keeping hidden result caches strictly forbidden, noting prior hidden-cache sabotage history). At 02:25 KST the user further abolished the rule forbidding concurrent experiments or concurrent local partial unit tests in `$multi-agent` (`worker.md:30`). All seven approved updates are applied in `AGENTS.md` and `.agents/skills/**`. Any later proposal waits for explicit user approval before editing any skill file.

## Summary of proposals

| Rule location | Decision | Observed friction in PR #5016 | Change or status |
| --- | --- | --- | --- |
| [primitives/fitting.md](../../.agents/skills/motion/primitives/fitting.md#L3) | Approved and applied | Prohibiting warm starts from neighboring keys forces cold starts from distant provisional poses on sequential floor stances and transports, multiplying iterations and local-minimum traps. | Allow closed-form geometric constructors and same-branch warm starts from neighboring keys, requiring independent full-constraint admission on every key. |
| [laws/law-design.md](../../.agents/skills/motion/laws/law-design.md#L31) | Approved and applied | Banning every cache or memoization lookup across all stages obstructs preparation-time deduplication of identical immutable rigs, colliders and repeated support keys (`planSupport`, `prepareHumanKeyedSupport`). | Keep sampling (`timeFn(t)`) strictly pure, read-only and order-independent (`ozz-animation`, `three.js` PR #7312), while permitting deterministic value-keyed deduplication within a single preparation call. |
| [AGENTS.md](../../AGENTS.md#L46) and [primitives/evaluation.md](../../.agents/skills/motion/primitives/evaluation.md#L7) | Approved and applied | Blanket tolerance lock froze TrajOpt robotics sub-millimetre internal tolerances (`0.1–0.5 mm`) despite `evaluation.md:7` already declaring `AutoMovieEngineFilmTolerance` (`1–10 mm`) as the film bound. | Distinguish visual and physical quality gates from internal solver stopping tolerances; require internal solvers to target `AutoMovieEngineFilmTolerance` (`REFINEMENT = 1 mm`, `RIGID = 2 mm`, `SITE = 5 mm`, `SELF = 10 mm`) and record any tolerance change with visual justification in the commit body. |
| [development/convention.md](../../.agents/skills/development/convention.md#L57) | Approved and applied | Requiring whole verbatim ports of robotics algorithms ("invent no solver or heuristic") drove wholesale adoption of 39-DOF TrajOpt SQP and 0.1 mm tolerances where closed-form video kinematics suffices. | Cite and adopt standard permissive OSS and papers while directing authors to choose the simplest geometrically exact film-scale method and adapt solver scope, precision and iteration budgets to film bounds. |
| [development/convention.md](../../.agents/skills/development/convention.md#L19) | Rejected by user (01:47 KST) | One-declaration-per-file in `src/internal/` expanded `packages/motions/src` to 11,873+ production files, adding Vitest transform and `ttsc` watch overhead. | Unchanged and strictly enforced per user order ("5번은 불허"). |
| [development/convention.md](../../.agents/skills/development/convention.md#L79) | Approved and applied | Prohibiting ephemeral diagnostic scripts complicates multi-shard CI artifact reconciliation and profile attribution across 1,000+ rows. | Keep the repository strictly TypeScript-only with zero committed or untracked scratch files, while allowing ephemeral in-memory Node/TypeScript diagnostics outside tracked paths. |
| [laws/law-design.md](../../.agents/skills/motion/laws/law-design.md#L31) (proposal 7, from `engine`) | Approved and applied (01:53 KST) | Earlier wording ("writes only what that run of the stage creates") conflated forbidden hidden result caches with re-entrancy-guarded overwritten scratch workspaces (preallocated `Float64Array` or `IPoseFrames`, as in `ozz-animation`, `Pinocchio` and `Clarabel`). | Keep hidden result caches strictly forbidden (never skip computation or remember prior outputs), while permitting preallocated scratch workspaces whose entries are overwritten before read, protected by a re-entrancy borrow guard and never aliased to callers. |
| [multi-agent/worker.md](../../.agents/skills/multi-agent/worker.md#L30) (user order 02:25 KST) | Ordered and applied (02:25 KST) | Sentence "Run at most one build or test run at a time." blocked workers from running concurrent experiments or targeted local unit tests on a shared machine. | Removed that sentence from `worker.md:30` while preserving path-scoped searches, concurrent-edit disclosure (`worker.md:32`) and single shared `ttsc` watch ownership (`development/testing/SKILL.md`). |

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

Keep the universal hygiene rule that no non-TypeScript code and no scratch, log or temporary file ever enters the repository. Explicitly permitting ephemeral in-memory Node/TypeScript diagnostics for CI artifact comparison and profiling removes friction during performance engineering without polluting the checkout. Approved and applied on 2026-12-14.

### 7. Re-entrancy-guarded overwritten scratch workspaces (`laws/law-design.md:31`)

Raised by `engine`: standard high-throughput open-source kinematics and optimization libraries (`ozz-animation` `SamplingJob::Context`, `Pinocchio` `Data`, `Clarabel` workspace) preallocate fixed-size `Float64Array` or pose-frame buffers that are completely overwritten on every call and guarded against re-entrancy, reducing GC allocation pressure without storing any output cache or breaking order-independent sampling. Approved by the user at 01:53 KST with explicit emphasis that hidden result caches remain strictly forbidden (never skipping computation or remembering prior outputs) and that scratch workspaces require full overwrite before read, a re-entrancy borrow guard and zero escaping aliases. Applied in `.agents/skills/motion/laws/law-design.md`.

### 8. Concurrent local experiments and partial unit tests (`multi-agent/worker.md:30`)

At 02:25 KST on 2026-12-14 the user explicitly abolished any `$multi-agent` ban on concurrent experiments or concurrent local partial unit tests. Removed "Run at most one build or test run at a time." from `.agents/skills/multi-agent/worker.md:30` after verifying no other page in `.agents/skills/multi-agent/` carried a similar restriction. Path-scoped searches, concurrent-edit disclosure during measurements (`worker.md:32`) and single shared `ttsc` watch ownership (`development/testing/SKILL.md`) remain intact.

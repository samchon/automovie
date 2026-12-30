# src/services/AutoMovieKinematicsWayLaying.ts#AutoMovieKinematicsWayLaying.lay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Lays all declared spatial ways (point paths, route paths, and start attitudes) for a timed staging, clocking each path and checking paired keys (`src/internal/way-playing/layWays.ts`). Contains no motion-, action-, character-, or rig-specific branches. Delegates start-pose binding to `bindStarts`, path clocking to `clockWay`, and weight preparation to `rigWeights`. Exercised in `src/services/AutoMovieKinematicsWayLaying.test.ts` across unrelated rigs, scales, orientations, paired/unpaired keys, zero-path stagings, and endpoint edit/restore parity (full suite previously passed across 935/935 Kinematics files and 6,391/6,391 tests; updated `layWays.ts` and work-count/edit-restore tests previously passed, 7/7 files, 31/31 selected passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips all non-path statements and `course.type === "rate"` statements immediately, and lazily initializes `wayProps`/`sharedStarts`, `preparedOrder` (`clockWay.prepare`), and `weights` (`rigWeights`) only when at least one spatial path exists (`AutoMovieKinematicsWayLaying.test.ts` asserts `[startCalls, layCalls, timeCalls] === [0, 0, 0]` on stagings with no spatial paths, previously passed).
- Direct calculation: reviewed and applied. Lays declared spatial paths directly from route/point declarations and key timing without running full-body pose solving or simulation.
- Solving: reviewed and applied. Uses `clockWay` only to solve unmet path timing/speed constraints when declared paths require clocking against body limits.
- Decomposition: reviewed and applied. Lays each spatial path independently while sharing one `wayProps`/`sharedStarts`, one `preparedOrder`, and one `weights` map across all paths in the staging.
- Bounds: reviewed and applied. Enforces path key pairing, speed/timing bounds, and staging tolerances via `clockWay`, reporting findings for unpaired keys or infeasible timing.
- Simplification: reviewed and applied. `src/internal/way-playing/layWays.ts` lazily constructs shared `wayProps`/`passes` once outside the per-statement loop (`currentStatement` closure avoids per-path spread wrappers) and searches link solids in `surfaceOf` with a plain nested loop (previously checked).
- Approximation: reviewed and applied. Inherits path-fitting and clocking tolerances from `AutoMovieKinematicsPathLaying` and `AutoMovieKinematicsPathTiming` (verified in `AutoMovieKinematicsWayLaying.test.ts`, previously passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Lazily shares `wayProps`/`sharedStarts`, `preparedOrder`, and `weights` across all spatial paths in one `lay` call with zero work on stagings without spatial paths (`[0, 0, 0]` spy calls) and exact endpoint edit/restore/fresh parity (`AutoMovieKinematicsWayLaying.test.ts`, previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics), with no global caches or `WeakMap` and zero playback solves.

- satisfied: true

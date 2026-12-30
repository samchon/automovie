# src/services/AutoMovieKinematicsMotionMeasuring.ts#AutoMovieKinematicsMotionMeasuring.trace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Samples a resolved statement's scalar or directional measure (and its derivative when supported) over a clipped motion interval and fits a single cubic staged curve within `props.tolerance` via `src/internal/motion-measuring/traceMotion.ts`. Contains no motion-, action-, character-, or rig-specific branches. Delegates interval clipping, measure resolution, clearance/physics preparation, rigid-pinned loose rolling surfaces (`pinSurface` + prepared `pairSurfaces` forwarded into `seeRound`), and curve tracing to their respective owners, propagating source findings in order before trace findings (`public trace propagates ordered solid source findings on usable curves and before null refusal (#8734)`). Verified across unrelated rigs, motions, invalid-input zero-read guards, and tolerance edit/restore parity in `src/services/AutoMovieKinematicsMotionMeasuring.test.ts` (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Clips `props.interval` to `motion.interval`, exits early on zero-length intervals, invalid statement/measure indices, or unsupported higher rates (`third rate`) before allocating `createContext(props, null)`, and constructs `rateSource` only when `hasRate(reader)` holds (`AutoMovieKinematicsMotionMeasuring.test.ts` verifies `0` `motion.curves` reads on invalid interval/statement/measure plus tolerance edit/restore parity, previously passed).
- Direct calculation: reviewed and applied. Evaluates declared coordinates, relative frames, rates, and shared frame tracks directly from compiled staged curves without running inverse kinematics or trajectory optimization.
- Solving: reviewed and not applicable. Performs adaptive curve fitting (`traceSource`) over already-compiled motion rather than solving unknown motion trajectories or running simulation.
- Decomposition: reviewed and applied. Separates interval validation, statement/measure lookup, shared track preparation (`sharedTrack`), value/rate source construction, and adaptive Hermite tracing (`traceSource`).
- Bounds: reviewed and applied. Subdivides intervals until observed error at quarter points and sampled observations is within `props.tolerance` or stops at `staging.staging.tolerance.time`, reporting a `missed` warning whenever the time-resolution floor leaves error above `tolerance` (`keeps the curve when the time resolution prevents the requested trace accuracy`, previously passed).
- Simplification: reviewed and applied. Shares a memoized `sharedTrack` (`memoizeTrack(prepareTrack(...))`) between `source` and `rateSource` for `distance`, `angle`, `speed`, and non-surface `direction` measures, defers `createContext` until after validation, passes `both` from `sourceSurfaces` into `seeRound` so `pairSurfaces` runs once, and `src/internal/motion-measuring/traceMotion.ts` groups missing-reason warning ranges in a single-pass `Map` (eliminating `O(D * |open|)` repeated `.filter().map()`, previously passed).
- Approximation: reviewed and applied. Fits piecewise cubic curves to `props.tolerance`, preserves discontinuities at knots, holds the nearest known value across missing spans with a `missing` warning, and reports a `missed` warning with the measured excess error when `tolerance.time` prevents meeting `props.tolerance`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Uses local per-call `createContext` and `memoizeTrack` with no global caches or `WeakMap`, reusing `sharedTrack` across value and derivative evaluation for supported frame measures, requiring zero playback solves, and preserving exact tolerance edit/restore parity (`AutoMovieKinematicsMotionMeasuring.test.ts` previously passed). Exposing `IMeasureContext` on public `trace` was reviewed and rejected because the sole monorepo multi-measure caller (`src/internal/frame-adding/followMeasures.ts:102`) already passes a lazy shared `IMeasureContext` directly to internal `traceMotion(props, context)`.

- satisfied: true

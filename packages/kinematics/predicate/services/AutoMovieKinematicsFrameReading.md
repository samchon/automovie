# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.delay

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes the effective `(second, side, stands)` at which a delayed derived frame reads its source frame, clamping to the latest arrival time among placing bodies while leaving non-delayed frames at the asked `(second, side)` with `stands: false` (`src/internal/frame-reading/delayedSecond.ts`). General across all frame rules, time scales, and body arrival schedules (`src/services/AutoMovieKinematicsFrameReading.test.ts`, verifying delayed clamping, non-delayed pass-through before `begin`, and skipping `held` subtrees), with no rig-specific logic and zero solves. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests). Local checks also passed (4/4 and 2/2).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `src/internal/frame-reading/delayedSecond.ts` short-circuits `rule.type !== "delayed"` immediately (`return { second, side, stands: false }`), performing zero `firstPlacement` traversals and zero `firstOf` calls for non-delayed frames even before `begin`, and skips `held` subtrees when walking `firstPlacement` (`AutoMovieKinematicsFrameReading.test.ts` verifies `firstOfCalls === 0` for non-delayed frames and skipping `held` subtrees, passed previously, 4/4 and 2/2).
- Direct calculation: reviewed and applied. Direct arithmetic `second - rule.seconds` (or optional `clock`) and `Math.max` over body start times.
- Solving: reviewed and not applicable. Pure time-shift calculation with no solver or simulation.
- Decomposition: reviewed and applied. Separates delayed timestamp resolution from spatial frame evaluation (`place`).
- Bounds: reviewed and applied. Switches to `side: "right"` with `stands: true` whenever `then < first || (then === first && side === "left")`.
- Simplification: reviewed and applied. `src/internal/frame-reading/delayedSecond.ts` replaced allocating `placersOf` flatMap arrays with an allocation-free recursive `firstPlacement` helper and an early non-delayed return (earlier checks, 4/4 and 2/2).
- Approximation: reviewed and not applicable. Exact floating-point subtraction and boundary comparison.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless pure function with allocation-free `firstPlacement`, zero `firstOf` calls on non-delayed frames, and no global cache or `WeakMap`, shared by frame readers across compilation and playback with zero playback solves (`AutoMovieKinematicsFrameReading.test.ts` previously passed `4/4` and `2/2`; the full suite previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates the world-space rigid transform and optional linear/angular velocity of any resolved frame list (`fixed`, `loose`, `offset`, `aligned`, `aimed`, `between`, `carried`, `mass`, `held`, `projected`, `base`) from swept body links (`src/internal/frame-reading/placeFrames.ts`). General across unrelated rigs, scales (0.01 to 100), and tilted orientations (`src/services/AutoMovieKinematicsFrameReading.test.ts` covering `loose`, `bases`, degenerate aim, missed projection warnings, missing loose/bases fail-closed, and duplicate-frame deduplication), delegating geometric rules to `@automovie/geometry` (`AutoMovieGeometryFrameRuleOperations`) via `placeFrame` and velocity propagation to `moveFrame` with zero pose solves. Full `AutoMovieKinematicsFrameReading.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests) and the expanded controls passed in earlier local checks (24 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Deduplicates repeated `IAutoMovieResolvedFrame` object references within `props.frames` using a call-local `known` `Map`, replaying cached values and re-scoping their warnings to each occurrence without recomputing `placeFrame` or `moveFrame` (`AutoMovieKinematicsFrameReading.test.ts` verifies duplicate-frame-ref work-count deduplication with per-index warnings, previously passed).
- Direct calculation: reviewed and applied. Evaluates frame transforms analytically from swept link transforms and canonicalizes quaternion sign (`(w || x || y || z) < 0`) so equal orientations have identical bits.
- Solving: reviewed and applied. Runs no pose solver or simulation; only invokes surface ray/projection search (`placeFrame`) when a frame has `rule.type === "projected"`.
- Decomposition: reviewed and applied. Evaluates each frame independently from pre-swept `links`/`bases`/`kept`/`loose` inputs and attaches per-occurrence segment prefixes (`["frames", index, ...]`).
- Bounds: reviewed and applied. Uses `props.tolerance` for surface containment in `projected` rules and reports explicit errors/warnings for missing bodies, missing `loose`/`bases`, ambiguous aims, or missed projections (`AutoMovieKinematicsFrameReading.test.ts`).
- Simplification: reviewed and applied. Canonicalizes quaternion sign in one branch, `src/internal/frame-reading/placeFrames.ts` skips allocating `known` `Map` when `props.frames.length <= 1`, and `moveFrame.ts` returns `null` before cloning `given` when source link velocities are absent (previously checked).
- Approximation: reviewed and not applicable. Exact rigid transform and analytical velocity evaluation; tests verify accuracy to `1e-6`..`1e-12` scaled by scene extent.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Single source of truth for frame semantics shared by solving, measuring, playing, and judging, with call-local deduplication (`known` `Map` allocated only when `frames.length > 1`) and no global cache or `WeakMap`, requiring zero playback solves. `src/services/AutoMovieKinematicsFrameReading.test.ts` verifies `loose`, `bases`, degenerate aim, missed projection, missing `loose`/`bases` fail-closed, and duplicate-frame-ref work-count deduplication with per-index warnings (previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedPart.moved

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Caller-supplied callback contract returning the target world-space frame transforms and velocities (`IMoved[]`) requested by frame additions for one `IRaisedPart` at `(second, side)` (`src/services/AutoMovieKinematicsMotionAddition.ts`, consumed by `readNear` in `src/internal/motion-addition/raiseFrames.ts`). General callback interface independent of any rig or addition law; delegates target synthesis to the caller. Previously checked in `src/services/AutoMovieKinematicsMotionAddition.raise.test.ts` (`12/12` previously passed, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. `raiseFrames` invokes `moved(second, side)` only at bends, supplied `looks`, and adaptive refinement midpoints/quarters (`%d looks over a steady lift add no poses and read each quarter on both sides` asserts exact `reads === 2 + 2 * (2 + count) + 6 * (3 + count)`, previously passed `12/12`).
- Direct calculation: reviewed and applied. Callback returns pre-evaluated target transforms directly at `(second, side)` without running a pose solver inside the callback.
- Solving: reviewed and not applicable. Callback contract; pose solving occurs in `raiseFrames` after `moved` returns.
- Decomposition: reviewed and applied. Separates addition curve evaluation (caller-owned `moved`) from inverse-kinematics pose solving and adaptive subdivision (`raise`).
- Bounds: reviewed and applied. `raiseFrames` stops refining when piece width drops below `2 * tolerance.time`, bounding `moved` invocations.
- Simplification: reviewed and applied. `src/internal/motion-addition/raiseFrames.ts` memoizes `near(second, side)` at held-interval `edges` in a call-local `known` map so `isFade` reuses endpoint reads without re-invoking `moved` or `poseBody` (`AutoMovieKinematicsMotionAddition.raise.test.ts` previously passed `12/12`).
- Approximation: reviewed and not applicable. Exact target callback contract.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Callback is stateless and request-scoped with call-local edge memoization in `raiseFrames` and no global cache or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsMotionAddition.raise.test.ts` previously passed `12/12`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.raise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Solves minimal differential pose corrections (`IAutoMovieResolvedPieces[]`) to track frame-addition targets over an already-finished base movement while keeping held links fixed and fading smoothly across hold boundaries (`src/internal/motion-addition/raiseFrames.ts`). General across unrelated rigs (4-link articulated chains, 2-joint rows, rigid blocks, held-root handoffs in `src/services/AutoMovieKinematicsMotionAddition.raise.test.ts`), with no motion- or rig-specific branches. Delegates pose solving to `AutoMovieKinematicsPoseSolve.bind({ kept: true })`, curve joining to `AutoMovieKinematicsPoseJoining.join`, folding to `AutoMovieKinematicsMotionFolding.fold`, and forward kinematics to `AutoMovieKinematicsTreeSweep.sweep` and `AutoMovieKinematicsFrameReading.place`. Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests). Local selections recorded 12/12 passed and 8/8 selected passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips solving at any look/midpoint/quarter where the already-joined movement meets targets within `ADDITION_SHARE` (0.1) of tolerance (`between two bends a pose is solved only where the joined ones miss what is asked there`, `%d looks over a steady lift add no poses...`), skips solving when `unknowns.length === 0` after recording missed warnings, checks quarters (`0.25, 0.75`) only when the midpoint (`0.5`) already passed, and scopes `readJoined(openStart, openEnd)` on refinement waves to only the active knot slice covering `[openStart, openEnd]` so converged outer spans are never re-joined (`AutoMovieKinematicsMotionAddition.raise.test.ts` `PoseJoining.join` spy verifies `waveKnotCounts.slice(0, -1).some(n => n < finalCount)`, previously passed `8/8`).
- Direct calculation: reviewed and applied. Reuses one pose across both sides of a knot whenever `isAlike` proves continuity within the cubic bend allowance (`BEND = 4/27`), avoiding duplicate left/right solves (`a bend counts by the way that it changes over the time beside it`).
- Solving: reviewed and applied. Binds one `AutoMovieKinematicsPoseSolve.bind({ kept: true })` per `raise()` call (`ROUNDS = 20`, `bindSpy === 1`, `solveSpy === 0` previously checked `12/12`) only at bends and unmet adaptive refinement instants over the part's declared `unknowns`; runs zero dynamics simulations.
- Decomposition: reviewed and applied. Splits each `IRaisedPart` into independent holder runs (`holderRuns`), solves each part separately, and fades across hold boundaries (`isFade`).
- Bounds: reviewed and applied. Stops adaptive subdivision when `b - a < 2 * tolerance.time`, clamps folded intermediate curves within rig ranges (`withinRanges`), and caps pose solver iterations at `ROUNDS = 20` while reporting unreachable deficits as `conflict` warnings.
- Simplification: reviewed and applied. `src/internal/motion-addition/raiseFrames.ts` memoizes `near(second, side)` at held-interval `edges`, binds one pose solver per `raise()` call, precomputes static `runBodies` and caches per-statement body lists, hoists `passingBodies`/`EMPTY_HABITS`/`EMPTY_STAYS`, maintains incrementally binary-inserted sorted knots (eliminating `[...knots].sort()`), scopes `readJoined(openStart, openEnd)` to active refinement slices, and uses a single-body fast path / `Map` lookup instead of linear `pose.bodies.find` in `solveKey` (previously checked `12/12` and `8/8`).
- Approximation: reviewed and applied. Joins solved pose differences with cubics and verifies both midpoint and quarter points against the original `moved` targets and held links within `0.1 * tolerance`, subdividing down to `2 * tolerance.time` (`a long way is halved until each second of it holds, and no further where nothing can bring it nearer`, previously passed `8/8`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses one bound `AutoMovieKinematicsPoseSolve.bind({ kept: true })` per `raise()` call (`bindSpy === 1`, `solveSpy === 0`), scopes `readJoined(openStart, openEnd)` to active unconverged knot slices (`PoseJoining.join` spy), memoizes held-interval edge reads, stores no global cache or `WeakMap`, requires zero playback solves, and preserves exact fresh/edit/restore parity (`AutoMovieKinematicsMotionAddition.raise.test.ts` previously passed `12/12` and `8/8`; the full suite previously passed).

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.tolerate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes the maximum permissible factor error for each measure-following addition so that no target coordinate or frame deviates beyond the staging tolerance (`src/internal/motion-addition/tolerateFactors.ts`). General across coordinate and frame targets, addition laws (`slider`, `wave`, `lag`, `decay` displacement and motion on moving links, `keys`), and spatial scales (`0.1` and `10`) in `src/services/AutoMovieKinematicsMotionAdditionTolerate.test.ts` and `src/services/AutoMovieKinematicsMotionAddition.test.ts`, with no motion- or rig-specific branches. Delegates trailing (`lag`) predecessor curve laying to `addLaws` (`layAddition` -> `writeWave`) and cubic extrema to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.cubicRange`). Earlier checks passed (935/935 Kinematics files, 6,391/6,391 tests, including the `#8148` value-only vs value-and-rate wave split). Local selections recorded 5/5 selected and 1/1 selected passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `[]` immediately when no addition has `follows`, bounds non-trailing additions in closed form (`closedBound`) without laying curves via `addLaws`, and restricts `addLaws` for trailing (`lag`) additions to only their transitive `predecessors` (`AutoMovieKinematicsMotionAddition.test.ts` Proxy proves zero reads on an unrelated non-following addition law plus target-weight 2x inverse scaling and restore parity, previously passed).
- Direct calculation: reviewed and applied. Computes closed-form bounds from `lawSize`, `greatestSize`, coordinate tolerances, and `frameLimit` without building cubic curves for non-trailing laws.
- Solving: reviewed and not applicable. Pure bound calculation; zero pose solving or simulation runs.
- Decomposition: reviewed and applied. Separates non-trailing additions (closed-form per addition) from trailing `lag` additions (predecessor dependency closure via `predecessors`).
- Bounds: reviewed and applied. Uses exact cubic piece ranges (`cubicRange`) to bound wave periods and frame vector lengths conservatively, returning `Infinity` when an addition moves nothing.
- Simplification: reviewed and applied. Avoids full `addLaws` curve generation for non-trailing additions, and `src/internal/motion-addition/tolerateFactors.ts` hoists `FRAME_MOTION_PASSES` as a module constant outside `frameLimit` (verified across `lag`, `decay` displacement/motion on moving links, `keys`, and Proxy zero-read/weight-scaling controls in earlier testing).
- Approximation: reviewed and applied. Conservative closed-form upper bounds on law amplitude and curve extrema for non-trailing laws; for trailing `lag` predecessors laid via `addLaws` -> `layAddition` -> `writeWave` (`#8148`), `writeWave.ts` separates value-only callers (`ratePerRadian === undefined`) from value-plus-rate callers (`layAddition.ts` passes `ratePerRadian = error`), normalizes `h^3 M4 / 81` by slowest base phase speed `whole / least.greatest`, and enforces inclusive `MOST_PIECES` on direct and expanded repeats (earlier checks included 6,391/6,391 tests and the `87/87` wave/addition suite).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with hoisted `FRAME_MOTION_PASSES` and no global cache or `WeakMap`, requiring zero playback solves; shares `readAddition`, `lawSize`, `greatestSize`, `scalePieces` (`#8100`), and `coordinateTolerance` with addition laying and preserves exact `lag`, `decay`, `keys`, zero-read unrelated-law, target-weight scaling, and edit/restore parity (`AutoMovieKinematicsMotionAddition.test.ts` and `AutoMovieKinematicsMotionAdditionTolerate.test.ts`, previously passed).

- satisfied: true

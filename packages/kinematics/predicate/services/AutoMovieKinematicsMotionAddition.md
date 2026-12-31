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

The bends, supplied looks and subdivisions of `raiseFrames` determine the requested seconds. The exact read counts passed for 1, 32 and 64 looks over a steady lift.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Callback is stateless and request-scoped with call-local edge memoization in `raiseFrames` and no global cache or `WeakMap`, requiring zero playback solves (`AutoMovieKinematicsMotionAddition.raise.test.ts` previously passed `12/12`, with 935/935 files and 6,391/6,391 tests passing across Kinematics).

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedBounds.rates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller of `raise` bounds how fast its own `moved` changes, because only the caller knows the curves behind it. The contract names no rig, motion or kind of addition. [boundMoved](../../src/internal/frame-adding/boundMoved.ts) supplies it in production from the place and attitude curves of the wanted frames, and [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) reads it for the spans between two cuts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. It is asked only for a span that the proof judges, and never where no unknown can move or no frame is asked for.
- Direct calculation: reviewed and applied. The production supplier reads the coefficients of one piece of each curve in closed form.
- Solving: reviewed and not applicable. No pose is solved in it.
- Decomposition: reviewed and applied. The caller bounds what is asked, and the proof bounds the links that follow it.
- Bounds: reviewed and applied. The entries follow the order of `moved` at the right side of the begin, which `listActive` gives to both. `null` says that nothing bounds a frame, and the proof then leaves the span open.
- Simplification: reviewed and applied. `movedAt` and `boundMoved` share `listActive`, so no second rule decides which frame is asked for.
- Approximation: reviewed and applied. The rates are upper bounds over the whole part. `knots` lists each second at which a piece or an addition ends, so no part has a jump inside.

The group `Between the seconds that are looked at` in `AutoMovieKinematicsMotionAddition.raise.test.ts` gives known, unknown and still bounds. The three selected cases passed. No case compares `boundMoved` itself with the read frames.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback keeps nothing between calls, and its curves belong to the request of its caller. An edit or its undo makes new curves and new bounds. Playback never calls it.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.raise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Solves minimal differential pose corrections (`IAutoMovieResolvedPieces[]`) to track frame-addition targets over an already-finished base movement while keeping held links fixed and fading smoothly across hold boundaries (`src/internal/motion-addition/raiseFrames.ts`). General across unrelated rigs (4-link articulated chains, 2-joint rows, rigid blocks, held-root handoffs in `src/services/AutoMovieKinematicsMotionAddition.raise.test.ts`), with no motion- or rig-specific branches. Delegates pose solving to `AutoMovieKinematicsPoseSolve.bind({ kept: true })`, curve joining to `AutoMovieKinematicsPoseJoining.join`, folding to `AutoMovieKinematicsMotionFolding.fold`, and forward kinematics to `AutoMovieKinematicsTreeSweep.sweep` and `AutoMovieKinematicsFrameReading.place`.

The selected steady lift, adaptive solves, proof between readings, fading hold and pose layout reuse through an edit and undo passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Skips solving at any look/midpoint/quarter where the already-joined movement meets targets within `ADDITION_SHARE` (0.1) of tolerance (`between two bends a pose is solved only where the joined ones miss what is asked there`, `%d looks over a steady lift add no poses...`), skips solving when `unknowns.length === 0` after recording missed warnings, checks quarters (`0.25, 0.75`) only when the midpoint (`0.5`) already passed, and scopes `readJoined(openStart, openEnd)` on refinement waves to only the active knot slice covering `[openStart, openEnd]` so converged outer spans are never re-joined (`AutoMovieKinematicsMotionAddition.raise.test.ts` `PoseJoining.join` spy verifies `waveKnotCounts.slice(0, -1).some(n => n < finalCount)`, previously passed `8/8`).
- Direct calculation: reviewed and applied. Reuses one pose across both sides of a knot whenever `isAlike` proves continuity within the cubic bend allowance (`BEND = 4/27`), avoiding duplicate left/right solves (`a bend counts by the way that it changes over the time beside it`).
- Solving: reviewed and applied. Binds one `AutoMovieKinematicsPoseSolve.bind({ kept: true })` per `raise()` call (`ROUNDS = 20`, `bindSpy === 1`, `solveSpy === 0` previously checked `12/12`) only at bends and unmet adaptive refinement instants over the part's declared `unknowns`; runs zero dynamics simulations.
- Decomposition: reviewed and applied. Splits each `IRaisedPart` into independent holder runs (`holderRuns`), solves each part separately, and fades across hold boundaries (`isFade`).
- Bounds: reviewed and applied. Stops adaptive subdivision when `b - a < 2 * tolerance.time`, clamps folded intermediate curves within rig ranges (`withinRanges`), and caps pose solver iterations at `ROUNDS = 20` while reporting unreachable deficits as `conflict` warnings.
- Simplification: reviewed and applied. `src/internal/motion-addition/raiseFrames.ts` memoizes `near(second, side)` at held-interval `edges`, binds one pose solver per `raise()` call, precomputes static `runBodies` and caches per-statement body lists, hoists `passingBodies`/`EMPTY_HABITS`/`EMPTY_STAYS`, maintains incrementally binary-inserted sorted knots (eliminating `[...knots].sort()`), scopes `readJoined(openStart, openEnd)` to active refinement slices, and uses a single-body fast path / `Map` lookup instead of linear `pose.bodies.find` in `solveKey` (previously checked `12/12` and `8/8`).
- Approximation: reviewed and not met. Solved pose differences are joined with cubics and compared with the original `moved` targets and the held links at each midpoint and, where that holds, at both quarters. They must lie within 0.1 of the tolerance, and a piece is halved down to `2 * tolerance.time`. The control is `a long way is halved until each second of it holds, and no further where nothing can bring it nearer`. Between these seconds [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) bounds the miss where the caller gives `bounds`. The joined joints are cubics between two knots, so the rates of the links bound each led frame and each held link, and `bounds.rates` bounds what is asked. A span that stays open is halved up to four times without a solve. Where a second in it misses more than the share, it is solved too, in at most three rounds. The proof is of the whole tolerance and not of its share of 0.1. [The frame comparison](../../src/internal/frame-moving/boundApart.ts) takes the tightest of the Hermite remainder, the chord bound from both accelerations and the travel from the nearer endpoint at the sum of both speeds, for translation and rotation matrices. When the two endpoint velocities are known, their maximum discrepancy plus the combined jerk times the squared gap divided by eight bounds the velocity error. Multiplying by half the gap covers the extra position or matrix error from the nearer end. The zero-jerk control passes with loose speed and acceleration limits, while a jerk limit of 1,000,000 leaves it open. [The matched-target control](../../src/internal/motion-addition/prepareRaiseProof.test.ts) proves a straight lift without fourth rates and leaves changes of target count, requested components or missing rate rows open. With only a first rate available the control proves a stationary target at zero speed and leaves a speed limit of 1,000,000 m/s open. The travel and chord bounds need no endpoint velocities. Without those velocities the Hermite remainder is excluded even when the fourth derivative vanishes. A constant target passes and a quadratic departure of 0.4 m with equal endpoints stays open. When span rates are unavailable the comparison reads the original target on the inside of both endpoints and away from the quarter grid. A measured miss can send the worst instant back to the solver. [The hidden lift](../../src/services/AutoMovieKinematicsMotionAddition.raise.test.ts) with declared bends and no derivative bounds meets the original tip tolerance at 4,097 independent times. It still receives an undecided warning. Without any interval bounds an arbitrary target callback can change between all reads. Its results are only joined cubics and cannot recover that callback or a new pose on playback.

When a bound on jerk is available without endpoint velocities, [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) uses the actual midpoint if both halves have the same duration. [quadraticError](../../src/internal/curve-writing/quadraticError.ts) bounds the residual by 5/4 of the largest of the three errors plus the third derivative remainder. `src/internal/motion-addition/prepareRaiseProof.test.ts#a midpoint and jerk certify a target without endpoint velocities` passed. A parabola peaking at half the distance tolerance needed one interior target read and was previously undecided. A peak of twice the tolerance returned the midpoint for correction. Kinematics still needs an enclosure from the producer for arbitrary callbacks or a finite list of instants to solve before playback.

The focused Kinematics selection passed 119 cases in 11 files. Independent review and full same-revision CI for the operation and its consumers remain outstanding.

Where the source has no bound or refinement is exhausted, the result retains the fitted corrections and an undecided warning for each affected part. The checks at individual times cannot bound every instant. The public callback without a bounds contract can still hide a lift between looks, as the comparison with and without that contract demonstrates. The production [raiseFrames](../../src/internal/frame-adding/raiseFrames.ts) supplies the contract.

What stays beyond the tolerance at the time limit is told as a `conflict`, and nothing is proved of an addition over the time in which it is followed only in part. The group `Between the seconds that are looked at` in `AutoMovieKinematicsMotionAddition.raise.test.ts` has a lift that every look misses, also beside a held link of a turning root, and reads it at 4,097 seconds. `prepareRaiseProof.test.ts` compares the proof with a turning root in closed form. The focused comparisons passed, including the checks on pose solves and quarter readings.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses one bound `AutoMovieKinematicsPoseSolve.bind({ kept: true })` per `raise()` call (`bindSpy === 1`, `solveSpy === 0`), scopes `readJoined(openStart, openEnd)` to active unconverged knot slices (`PoseJoining.join` spy), memoizes held-interval edge reads, stores no global cache or `WeakMap` and requires zero playback solves. All of it ends with the call, so an edit or its undo starts afresh. The comparison of both in `AutoMovieKinematicsMotionAddition.raise.test.ts` passed in `raise reuses bound pose rig layouts across keys and matches fresh/edit/restore parity`.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.tolerate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes the maximum permissible factor error for each measure-following addition so that no target coordinate or frame deviates beyond the staging tolerance (`src/internal/motion-addition/tolerateFactors.ts`). General across coordinate and frame targets, addition laws (`slider`, `wave`, `lag`, `decay` displacement and motion on moving links, `keys`), and spatial scales (`0.1` and `10`) in `src/services/AutoMovieKinematicsMotionAdditionTolerate.test.ts` and `src/services/AutoMovieKinematicsMotionAddition.test.ts`, with no motion- or rig-specific branches. Delegates trailing (`lag`) predecessor curve laying to `addLaws` (`layAddition` -> `writeWave`) and cubic extrema to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.cubicRange`).

[writeWave](../../src/internal/motion-addition/writeWave.ts), [sumPieces](../../src/internal/motion-addition/sumPieces.ts) and [curveOfScalarKeys](../../src/internal/motion-addition/curveOfScalarKeys.ts) lay the predecessors of a trailing addition. The selected trailing-joint and changing-period controls passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `[]` immediately when no addition has `follows`, bounds non-trailing additions in closed form (`closedBound`) without laying curves via `addLaws`, and restricts `addLaws` for trailing (`lag`) additions to only their transitive `predecessors` (`AutoMovieKinematicsMotionAddition.test.ts` Proxy proves zero reads on an unrelated non-following addition law plus target-weight 2x inverse scaling and restore parity, previously passed).
- Direct calculation: reviewed and applied. Computes closed-form bounds from `lawSize`, `greatestSize`, coordinate tolerances, and `frameLimit` without building cubic curves for non-trailing laws.
- Solving: reviewed and not applicable. Pure bound calculation; zero pose solving or simulation runs.
- Decomposition: reviewed and applied. Separates non-trailing additions (closed-form per addition) from trailing `lag` additions (predecessor dependency closure via `predecessors`).
- Bounds: reviewed and applied. Uses exact cubic piece ranges (`cubicRange`) to bound wave periods and frame vector lengths conservatively, returning `Infinity` when an addition moves nothing.
- Simplification: reviewed and applied. Avoids full `addLaws` curve generation for non-trailing additions, and `src/internal/motion-addition/tolerateFactors.ts` shares the constant `FRAME_MOTION_PASSES` of `src/internal/frame-moving/FRAME_MOTION_PASSES.ts` with the proof of `raise` (verified across `lag`, `decay` displacement/motion on moving links, `keys`, and Proxy zero-read/weight-scaling controls in earlier testing).
- Approximation: reviewed and applied. Conservative closed-form upper bounds on law amplitude and curve extrema for non-trailing laws; for trailing `lag` predecessors laid via `addLaws` -> `layAddition` -> `writeWave` (`#8148`), `writeWave.ts` separates value-only callers (`ratePerRadian === undefined`) from value-plus-rate callers (`layAddition.ts` passes `ratePerRadian = error`), normalizes `h^3 M4 / 81` by slowest base phase speed `whole / least.greatest`, and enforces inclusive `MOST_PIECES` on direct and expanded repeats (earlier checks included 6,391/6,391 tests and the `87/87` wave/addition suite).

A wave with a changing period now takes its phase from the logarithm unless the ratio underflows to zero, and adds up its passes there. No case reaches that underflow on the current source. The number of pieces keeps the ratio clear of -1, so no threshold guards that end any more. The threshold `1e-12` only chooses between the logarithm and the sum, and no case compares both ways there. The selected value-only wave, error, piece count and changing-period cases passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless per call with hoisted `FRAME_MOTION_PASSES` and no global cache or `WeakMap`, requiring zero playback solves. It shares `readAddition`, `lawSize`, `greatestSize`, `scalePieces` (`#8100`), and `coordinateTolerance` with addition laying. The selection passed the target weight edit and undo in `tolerate covers lag, decay, keys and frame targets across unrelated rigs with closed-form non-trailing work` and the amplitude and empty cases in `AutoMovieKinematicsMotionAdditionTolerate.test.ts`.

- satisfied: true

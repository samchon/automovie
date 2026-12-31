# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedPart.moved

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Caller-supplied callback contract returning the target world-space frame transforms and velocities (`IMoved[]`) requested by frame additions for one `IRaisedPart` at `(second, side)` (`src/services/AutoMovieKinematicsMotionAddition.ts`, consumed by `readNear` in `src/internal/motion-addition/raiseFrames.ts`). General callback interface independent of any rig or addition law; delegates target synthesis to the caller.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) asks for targets at bends, supplied looks and during refinement. [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) can also request one-sided endpoint, midpoint and interior readings to compare the joined movement against the target.
- Direct calculation: reviewed and applied. The caller provides the frame transforms and velocities for a second and a side. Reading this target is separate from finding a pose that attains it. The interface cannot guarantee the cost of arbitrary caller code.
- Solving: reviewed and not applicable. Callback contract; pose solving occurs in `raiseFrames` after `moved` returns.
- Decomposition: reviewed and applied. Separates addition curve evaluation (caller-owned `moved`) from inverse-kinematics pose solving and adaptive subdivision (`raise`).
- Bounds: reviewed and applied. `raiseFrames` stops refining when piece width drops below `2 * tolerance.time`, bounding `moved` invocations.
- Simplification: reviewed and applied. `src/internal/motion-addition/raiseFrames.ts` memoizes `near(second, side)` at held-interval `edges` in a call-local `known` map so `isFade` reuses endpoint reads without re-invoking `moved` or `poseBody`.
- Approximation: reviewed and not applicable. Exact target callback contract.

The bends, supplied looks and subdivisions of `raiseFrames` determine the requested seconds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) keeps edge readings within one raise. Playback receives the written correction pieces. It has no callback through which to recover a missed target. They cannot establish that an arbitrary supplied callback is stateless.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedBounds.rates

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The caller of `raise` bounds how fast its own `moved` changes, because only the caller knows the curves behind it. The contract names no rig, motion or kind of addition. [boundMoved](../../src/internal/frame-adding/boundMoved.ts) supplies it in production from the place and attitude curves of the wanted frames, and [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) reads it for the spans between two cuts.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. It is asked only for a span that the proof judges, and never where no unknown can move or no frame is asked.
- Direct calculation: reviewed and applied. The production supplier reads the coefficients of one piece of each curve in closed form.
- Solving: reviewed and not applicable. No pose is solved in it.
- Decomposition: reviewed and applied. The caller bounds what is asked, and the proof bounds the links that follow it.
- Bounds: reviewed and applied. The entries follow the order of `moved` at the right side of the begin, which `listActive` gives to both. `null` says that nothing bounds a frame, and the proof then leaves the span open.
- Simplification: reviewed and applied. `movedAt` and `boundMoved` share `listActive`, so no second rule decides which frame is asked.
- Approximation: reviewed and applied. The rates are upper bounds over the whole part. `knots` lists each second at which a piece or an addition ends, so no part has a jump inside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The callback keeps nothing between calls, and its curves belong to the request of its caller. An edit or its undo makes new curves and new bounds. Playback never calls it.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.raise

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) seeks pose corrections for frame additions over an existing movement. It separates holder runs and checks held links while following the targets. Kinematics owns the pose solve, joining, folding and frame placement. The solve has a finite budget. It establishes neither a global minimum nor reachability of every requested pose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. [raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) checks each requested side of a bend. With no unknowns, an empty target list or a pose that already serves the targets skips `solveKey`. When a target is unmet the same branch still calls `solveKey` to obtain the missed constraints and ordered findings. Neither outcome creates a correction knot for that side. With unknowns available, an already joined pose can serve both sides.
- Direct calculation: reviewed and applied. Reuses one pose across both sides of a knot whenever `isAlike` proves continuity within the cubic bend allowance (`BEND = 4/27`), avoiding duplicate left/right solves.

[raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) groups the original pieces once across parts. Holder changes compare the two sides of a cut within that body's row. The joined poses use an index belonging to that joined list only. Each replacement list gets a new index.

[boundMoved](../../src/internal/frame-adding/boundMoved.ts) includes both sides of each repeated pass within the frame's interval. [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) can bound a position or rotation matrix difference without endpoint velocities. For four equally spaced nodes the absolute sum of cubic interpolation weights is at most 7/4. The product of distances is at most the fourth power of the spacing. On the first and last four of five equally spaced readings, add the fourth derivative bound times that product divided by 24. This comparison requires representable equal gaps at least as long as the time tolerance. A target whose rates are `null` gets no certificate, and its run is told as undecided.
- Solving: reviewed and applied to frame corrections. The caller supplies a target. Unknown root and joint corrections may be needed to attain it while retaining held links. The pose budget is 20 rounds. With no unknowns, the remaining dispatch for an unmet target serves diagnostics. There is no coordinate to adjust. No physical simulation supplies the target.
- Decomposition: reviewed and applied. Splits each `IRaisedPart` into independent holder runs (`holderRuns`), solves each part separately, and fades across hold boundaries (`isFade`).
- Bounds: reviewed and applied. Stops adaptive subdivision when `b - a < 2 * tolerance.time`, clamps folded intermediate curves within rig ranges (`withinRanges`), and caps pose solver iterations at `ROUNDS = 20` while reporting unreachable deficits as `conflict` warnings.
- Simplification: reviewed and applied. `src/internal/motion-addition/raiseFrames.ts` memoizes `near(second, side)` at held-interval `edges`, binds one pose solver per `raise()` call, precomputes static `runBodies` and caches per-statement body lists, hoists `passingBodies`/`EMPTY_HABITS`/`EMPTY_STAYS`, maintains incrementally binary-inserted sorted knots (eliminating `[...knots].sort()`), scopes `readJoined(openStart, openEnd)` to active refinement slices, and uses a single-body fast path / `Map` lookup instead of linear `pose.bodies.find` in `solveKey`.
- Approximation: reviewed and applied. Solved pose differences are joined with cubics and compared with the original `moved` targets and the held links at each midpoint and, where that holds, at both quarters. They must lie within 0.1 of the tolerance, and a piece is halved down to `2 * tolerance.time`. Between these seconds [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) bounds the miss where the caller gives `bounds`. The joined joints are cubics between two knots, so the rates of the links bound each led frame and each held link, and `bounds.rates` bounds what is asked. A span that stays open is halved up to four times without a solve. Where a second in it misses more than the share, it is solved too, in at most three rounds. The proof is of the whole tolerance and not of its share of 0.1. [The frame comparison](../../src/internal/frame-moving/boundApart.ts) takes the tightest of the Hermite remainder, the chord bound from both accelerations and the travel from the nearer endpoint at the sum of both speeds, for translation and rotation matrices. When the two endpoint velocities are known, their maximum discrepancy plus the combined jerk times the squared gap divided by eight bounds the velocity error. Multiplying by half the gap covers the extra position or matrix error from the nearer end. The travel and chord bounds need no endpoint velocities. Without those velocities the Hermite remainder is excluded even when the fourth derivative vanishes. When span rates are unavailable the comparison reads the original target on the inside of both endpoints and away from the quarter grid. A measured miss can send the worst instant back to the solver. A caller that leaves `bounds` out asks for no proof. An arbitrary target callback can change between all reads, so the contract of `raise` states that such an answer holds at the seconds looked at and at `instants` and says nothing of the time between.

The fallback for undecided time is the original target, read while the correction is prepared. `keepInstants` in [raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) compares the joined movement with `moved` and the held links on both sides of each second in `instants`, and solves one pose there where they miss a tenth of the tolerance. It compares again after every pass that added a knot, because a new knot bends the cubic beside it. An instant between two demands of a hold is asked for the held link and the place that the joined movement gives the frame, as every second of that time is. An instant nearer than the time tolerance to a solved second gets no knot of its own. Each repetition needs a new knot at least that far from the others, so their number is finite. The production [raiseFrames](../../src/internal/frame-adding/raiseFrames.ts) passes the second of a point demand, and [wantedFrames](../../src/internal/frame-adding/wantedFrames.ts) has a knot of its target there, read from the original frames and shifts.

When the endpoint comparison leaves a gap open, [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) checks whether a midpoint can suffice before reading it. It compares a held link with the same link below and a moved frame with its own target, even when velocities are available. [quadraticError](../../src/internal/curve-writing/quadraticError.ts) uses the two actual spacings. On equal halves the residual is at most 5/4 of the largest error plus the third derivative remainder. An arbitrary callback supplies an enclosure in `bounds` or names the seconds that matter in `instants`.

[raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) includes the producer's change times in the raising clock. It reads the target on both sides of each and solves a pose only where the joined movement misses either. Where the rates are `null`, the proof calls the original target at both ends and at complementary irrational fractions of each candidate span. A measured violation enters the ordinary correction loop. The hull of the unproved runs is told once for each part even if every reading agrees. The production [raiseFrames](../../src/internal/frame-adding/raiseFrames.ts) supplies the rate contract. What stays open behind the preparation budget is told as an `undecided` warning. The corrections stay usable and hold at the solved seconds and at `instants`. That is no bound for the time between them.

[prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) prepares a view below the lift and one for the joined movement. Each view passes its own [placement lookup](../../src/internal/pose-joining/findPieces.ts) through [frameMotion](../../src/internal/frame-moving/frameMotion.ts) to [readPose](../../src/internal/frame-moving/readPose.ts). Both sides of a cut select their own pieces. The two views never share an answer just because the times agree. [boundFrames](../../src/internal/frame-moving/boundFrames.ts) counts an ancestor once per body and separates detached branches at their cuts. A written root also governs the bound when the original body was declared fixed.

What stays beyond the tolerance at the time limit is told as a `conflict`, and nothing is proved of an addition over the time in which it is followed only in part. On an open span [prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) reads the held links from the original and corrected movements at the same second and side. The largest normalized miss of a held link or target supplies the next correction site. A frame without a rate bound and a movement too fast for four halvings and three rounds remain open for these reasons, and no curve over them is claimed to be within the tolerance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) allocates the target map only on demand. At zero duration [boundApart](../../src/internal/frame-moving/boundApart.ts) keeps the larger endpoint miss without dividing by the duration.

[findPieces](../../src/internal/pose-joining/findPieces.ts) binds each prepared lookup to the piece list supplied by its caller. Neither `prepare` nor `reader` stores the lookup at module scope. A correction that replaces the list needs its own lookup.

[prepareRaiseProof](../../src/internal/motion-addition/prepareRaiseProof.ts) uses separate piece lookups for the base and corrected movement. Each comparison reads the requested side against its own movement. The lookup used for the original path cannot supply an edited correction. [raiseFrames](../../src/internal/motion-addition/raiseFrames.ts) shares the solver binding, held-edge readings and body lists within the call. Only the joined pieces leave preparation for playback.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.tolerate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes the maximum permissible factor error for each measure-following addition so that no target coordinate or frame deviates beyond the staging tolerance (`src/internal/motion-addition/tolerateFactors.ts`). Delegates trailing (`lag`) predecessor curve laying to `addLaws` (`layAddition` -> `writeWave`) and cubic extrema to `@automovie/geometry` (`AutoMovieGeometryCubicPieceOperations.cubicRange`).

[writeWave](../../src/internal/motion-addition/writeWave.ts), [sumPieces](../../src/internal/motion-addition/sumPieces.ts) and [curveOfScalarKeys](../../src/internal/motion-addition/curveOfScalarKeys.ts) lay the predecessors of a trailing addition.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Returns `[]` immediately when no addition has `follows`, bounds non-trailing additions in closed form (`closedBound`) without laying curves via `addLaws`, and restricts `addLaws` for trailing (`lag`) additions to only their transitive `predecessors`.
- Direct calculation: reviewed and applied. Computes closed-form bounds from `lawSize`, `greatestSize`, coordinate tolerances, and `frameLimit` without building cubic curves for non-trailing laws.
- Solving: reviewed and not applicable. Pure bound calculation; zero pose solving or simulation runs.
- Decomposition: reviewed and applied. Separates non-trailing additions (closed-form per addition) from trailing `lag` additions (predecessor dependency closure via `predecessors`).
- Bounds: reviewed and applied. Uses exact cubic piece ranges (`cubicRange`) to bound wave periods and frame vector lengths conservatively, returning `Infinity` when an addition moves nothing.
- Simplification: reviewed and applied. Avoids full `addLaws` curve generation for non-trailing additions, and `src/internal/motion-addition/tolerateFactors.ts` shares the constant `FRAME_MOTION_PASSES` of `src/internal/frame-moving/FRAME_MOTION_PASSES.ts` with the proof of `raise`.
- Approximation: reviewed and applied. Conservative closed-form upper bounds on law amplitude and curve extrema for non-trailing laws; for trailing `lag` predecessors laid via `addLaws` -> `layAddition` -> `writeWave` (`#8148`), `writeWave.ts` separates value-only callers (`ratePerRadian === undefined`) from value-plus-rate callers (`layAddition.ts` passes `ratePerRadian = error`), normalizes `h^3 M4 / 81` by slowest base phase speed `whole / least.greatest`, and enforces inclusive `MOST_PIECES` on direct and expanded repeats.

A wave with a changing period now takes its phase from the logarithm unless the ratio underflows to zero, and adds up its passes there. The number of pieces keeps the ratio clear of -1, so no threshold guards that end any more.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[tolerateFactors](../../src/internal/motion-addition/tolerateFactors.ts) shares the sided lookup of the supplied movement across the decay targets that read its velocities. No piece grouping is built by this reader when no such target asks for a pose.

Stateless per call with hoisted `FRAME_MOTION_PASSES` and no global cache or `WeakMap`, requiring zero playback solves. It shares `readAddition`, `lawSize`, `greatestSize`, `scalePieces` (`#8100`), and `coordinateTolerance` with addition laying.

- satisfied: true

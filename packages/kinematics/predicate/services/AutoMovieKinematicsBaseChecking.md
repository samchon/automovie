# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.check

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

For a held contact, [prepareHeldProof](../../src/internal/least-work/prepareHeldProof.ts) shares one movement index between the frames and searches the derived cuts by halves. [searchFaults](../../src/internal/least-work/searchFaults.ts) keeps intervals where the readings passed but the proof could not decide the gap, apart from measured failures. A reused hold retains its open time after clipping and is told with the current statement number.

For rolling contacts [followRound](../../src/internal/least-work/followRound.ts) passes the relation's distance allowance, falling back to the staging allowance, to [prepareRolling](../../src/internal/surface-rolling/prepareRolling.ts). The reader evaluates the supplied movement. It does not choose the rotation of a free wheel. A stationary pair with constant curves needs no integration. With fixed orientations and one uninterrupted translation over a plane the contact axes are constant. Projecting the relative displacement from the start gives the signed slip directly. Each side must be fixed in the world or have a single unheld piece with constant joints and attitude, without detachment, repetition or a terminal jump. The moving root must have one polynomial covering the interval.

For changing axes, holders or piece boundaries the reader uses the preceding completed integrals and integrates up to the requested second. Each smooth part compares the three-point integral with the sum on its halves. Its share of the distance allowance is proportional to duration. Agreement estimates the integral error and cannot certify every instant of the contact. A clock that cannot split the interval or a non-finite estimate returns a reason.

Where a bearing contact states no friction, [readSupports](../../src/internal/least-work/readSupports.ts) reads the balance as if that contact never slipped. A larger friction only widens what the contacts can bear, so what misses there misses at any friction and is reported for correction. Nothing that passes is called proved: no interval proof is used, every searched part stays open with the missing friction as its reason, and the answer keeps that reason as untested.

Audits a compiled movement over a time interval against rig limits, couplings, balance, clearances, velocity jumps, and staging statements, and partitions unmet violations into minimal coupled solver spans (`src/internal/least-work/checkMovement.ts`). The rigs, couplings and statements it reads come from the staging, and no branch names a motion, action, character or rig. Moves nothing and performs no pose solves; delegates spatial, polynomial, and contact checks to internal kinematics helpers and `@automovie/geometry` / `@automovie/physics` primitives.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Lazily prepares `prepared` when omitted, skips rate-cut partitioning when no speed or acceleration limits exist, and skips balance checks for loose simulated bodies and flights; `readClearances` performs only a linear read over caller-supplied pre-measured `clearances` without running narrowphase.
- Direct calculation: reviewed and applied. Evaluates polynomial rig ranges and coordinate rate goals analytically over cubic pieces without time-step sampling; checks stationary spans only at endpoints.
- Solving: reviewed and applied. Runs no pose solver or dynamics simulation; only builds connected solver spans (`chooseSpans`) from actual violations so met movements return zero spans.
- Decomposition: reviewed and applied. Splits violations into independent connected components by shared unknowns and overlapping intervals, so wishes that share a joint at one time are one solve and all others are apart.
- Bounds: reviewed and applied. Uses outward polynomial extrema (`ranges`) and exact root crossings for cubic limits, aligns solid/stick clearance violation weights with `solidSlack(near)`, and uses `FRAME_STEP` (`1/30 s`) sampling plus knot midpoints for non-polynomial measures; records untested intervals explicitly when mass, force, or wanted curves are absent. Balance has a proof over whole intervals: `readSupports.ts` hands `searchFaults.ts` a bound that shows for every second that the contacts bear the load. The search asks it before it reads, halves what it does not cover and reads there. A gap between two readings that hold is halved down to the tolerance of time, with at most as many readings again. A goal of a root in world axes with a constant attitude has a proof too: `rootWithin.ts` encloses the cubic over the asked interval, and a window that is left for a while is read only around that while.
- Simplification: reviewed and applied. Reuses one position cubic extrema series per coordinate across lower and upper range bounds (`ranges` deduplication in `checkMovement.ts`), and `prepareCheck` shares lazy `parts`/`holders`/`distances`/`graph`/`sharedLimits` and `prior` static requirements across looks.
- Approximation: reviewed and not applicable. Performs zero curve fitting or surrogate interpolation; evaluates cubic coordinate ranges and measured ball borders analytically over all time, so a border that is passed between two pictures is found, and evaluates non-polynomial frame goals directly at knots, midpoints, and `FRAME_STEP` (`1/30 s`) as specified by `AutoMovieKinematicsBaseChecking.check`.

For balance, [prepareLoadProof](../../src/internal/mass-movement/prepareLoadProof.ts) bounds the load and asks whether the contacts can bear it. For non-rolling relations [statementFaults](../../src/internal/least-work/statementFaults.ts) passes [prepareHeldProof](../../src/internal/least-work/prepareHeldProof.ts) to [searchFaults](../../src/internal/least-work/searchFaults.ts). The latter still reads the ordinary grid and predicted peaks. For position the proof first bounds departure from the chord by the greatest second derivative times the squared span divided by eight. Where both endpoint rates are available the Hermite controls and fourth derivative remainder from `boundFrames` give a second test for position or complete turns. A slip starting without a rate can use a parabola and a third derivative bound. With some turns open, the short rotation vector component has magnitude at most π times the matching quaternion component. This supplies a chord test for held turn intervals containing zero. The search shares a bound over a part and tries a shorter interval if necessary. It adds at most as many readings as the original list, in breadth-first order.

When no placement can carry a load, [readSupports](../../src/internal/least-work/readSupports.ts) uses [prepareReserveReader](../../src/internal/mass-movement/prepareReserveReader.ts) to name a limiting force or moment. For one corner, [limitsOfLoad](../../src/internal/mass-movement/limitsOfLoad.ts) tests the moment along the applied force. Translating the centre can only add a moment perpendicular to that force, so a couple along the force cannot be corrected by moving the centre, while an offset across it can. With zero force the whole moment remains.

For a surface over a plane the height adds the lowest rotated offset to the frame height. If the farthest point has radius R, the offset changes at most twice R times the greatest quaternion rate per second. The minimum obeys the same bound when the lowest edge changes. Its departure from the chord is at most half that rate times the span. At the first reading only the horizontal slip starts at zero.

For a constant partial turn that excludes zero, the short rotation vector at the first reading is a candidate. Up to a half turn its rate in degrees is at most 180 times the quaternion rate. If that bound keeps the vector short and within tolerance, the representation chosen by `chooseTurn` misses by no more. Otherwise the search can subdivide.

[statementBounds](../../src/internal/least-work/statementBounds.ts) keeps the cubic of a keyed hold as both limits and supplies the key cuts to the movement check. For a keyed place the four controls of that cubic are subtracted from the chord or the Hermite controls. For a keyed turn the short vector can be tested against all four controls plus its change bound.

For a moving range the check compares the two sets of cubic controls separately while their order holds. The height check uses the bearing plane even when named second. For two points or spheres it bounds the centre distance by the speed of their relative translation and the motion of the upper centre about its frame. A proved turn does not accept an interval whose initial height is absent: the check asks for a closer reading there and accepts the interval when both heights and the turn are supplied. A change of nearest features on more general surfaces or a gap left after the reading budget can still hide an excursion. The contract of `check` distinguishes these samples from a proof.

[movementParts](../../src/internal/least-work/movementParts.ts) also cuts where a link comes off. Before that second the link follows its body, and after it a curve of its own, so a link that rests once it is off does not count as resting while its body still moves.

When checking for rest, [changesDuring](../../src/internal/mass-movement/changesDuring.ts) filters out constant curves before the sweep. [changesDuringFrom](../../src/internal/mass-movement/changesDuringFrom.ts) keeps a piece cursor per moving curve for successive cuts. Both use [curveRangeChanges](../../src/internal/mass-movement/curveRangeChanges.ts) with the same rounding allowance and include the terminal hold only when the interval straddles the jump.

`swingFaults.ts`, `placedLock.ts` and `missingClearances.ts` in `src/internal/least-work` state directly when a step has no interior second, when an overlap is empty and when a gap is too small. Every number takes the same branch as before, so the verdict rests on the source.

For non-rolling holds, [searchFaults](../../src/internal/least-work/searchFaults.ts) retains the starts of unresolved gaps, so a proved hold and passing samples after the subdivision budget ran out stay apart. It tests the samples already collected when narrowing a miss and merges consecutive passing gaps into `IPartFaults.unproved`. A measured miss breaks a gap. A failed reading still goes to `missing`. [findRequirements](../../src/internal/least-work/findRequirements.ts) uses the current statement number for any answer with gaps, including a retained answer. [playSteps](../../src/internal/leg-solving/playSteps.ts) passes only the chosen movement's requirements to [tellUnprovedContacts](../../src/internal/leg-solving/tellUnprovedContacts.ts).

The search continues through an empty row on a hold, such as a kept turn or a slip that has no value yet, and [prepareHeldProof](../../src/internal/least-work/prepareHeldProof.ts) asks for subdivision when a kept direction is absent at the second endpoint. General curved contacts and exhausted searches stay undecided where a bound is unavailable.

The check preserves the distinction between a bounded interval, an interval with a measured fault, an unavailable reading and a gap between passing samples. The last case carries its own seconds and statement through the same result as the check. This satisfies the interval reporting requirement without claiming a bound on a sampled gap.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Accepts reusable `prepared` staging metadata and `last` / `beside` prior check results to reuse unchanged requirement and support answers across looks, so what did not move is not tested again, with no global cache or `WeakMap` and no playback solve. A look reads only the arguments it is given, so an edit and its undo are answered from the current movement. `clearances` in `IAnswers` filters caller-supplied clearance results in one pass.

- satisfied: true

# src/services/AutoMovieKinematicsBaseChecking.ts#AutoMovieKinematicsBaseChecking.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Precomputes movement-independent rig limit requirements, jump reasons, part schedules, and statement metadata for one staging and schedule, with optional `prior?: IPrepared | null` reuse across schedule edits (`src/services/AutoMovieKinematicsBaseChecking.ts` -> `src/internal/least-work/prepareCheck.ts`). It reads the rigs and statements of the staging, and no branch names a motion, action, character or rig. Delegates holder reading to `AutoMovieKinematicsHolderReading.read`, clearance ground preparation to `prepareMovementGround`, and tie ground preparation to `prepareTieGround`; runs zero solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Defers `holders`, `distances`, `graph`, `parts` (lazy getter `get parts()`), and `sharedLimits` (rate allowances and rate cuts) behind lazy accessors so a pure range check never builds rate cuts, part schedules, holder tables, clearance ground, or the dependency graph.
- Direct calculation: reviewed and applied. Computes schedule bounds, body sets, and statement intervals directly in linear passes over bodies and statements.
- Solving: reviewed and not applicable. Performs no solving or simulation.
- Decomposition: reviewed and applied. Separates per-body rig requirements (`rigs`), per-statement metadata (`statements`), and lazy cross-body structures (`holders`, `distances`, `graph`).
- Bounds: reviewed and not applicable. No iterative search or refinement runs during preparation.
- Simplification: reviewed and applied. Public `AutoMovieKinematicsBaseChecking.prepare(props, prior)` forwards the optional `prior` to `prepareCheck(props, prior)`. With the same reads and stage, `prepareCheck` keeps the requirements marked `independentOfSchedule` and each statement's `bodies`/`ground`/`plain` by identity.
- Approximation: reviewed and not applicable. Exact structural preparation without fitting or interpolation.

The lazy `graph` reads `placedLock.ts`, which skips an empty overlap by a direct comparison. Every number takes the same branch as before, so the verdict rests on the source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Returns a request-scoped `IPrepared` object with lazy memoized accessors (`holders`, `distances`, `parts`, `graph`, `sharedLimits`), supports optional `prior` reuse across schedule edits on the same staging, and uses no module-level cache or `WeakMap`. `prepareCheck` takes from `prior` only when its reads are identical and its stage is the same (`isSameStage`), so an edit of either prepares anew, and repeated `check` calls share one preparation.

- satisfied: true

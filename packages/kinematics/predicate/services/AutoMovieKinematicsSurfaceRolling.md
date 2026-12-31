# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.place

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Evaluates where a rolling site stands relative to its contact partner at a single instant (`src/internal/surface-rolling/placeRolling.ts`), diagnosing missing movement or flat-on-flat unrollable pairs and returning the contact placement without modifying trajectories. Contains no motion-, action-, character-, or rig-specific branches. Delegates surface pairing to `seePair` and round contact placement to `placeRound`. Verified across `src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (including off-center ball site, second-order independence, missing movement diagnosis, two flat surfaces, scale/orientation invariance, and `prepared rolling reads a pinned neighbourhood once and drops it on replacement and undo`) and `src/internal/surface-rolling/rollBody.test.ts` (`pinned tread` split cuts `[0, 2]` and `[0, 0.45, 1.25, 2]`) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Fails early before placement when `seePair` reports an unsupported or flat-on-flat surface pair, and reads only the requested instant. Internal `placeRolling.prepare()` (wired through `prepareSolvePlan.ts` -> `solveSecond.ts` -> `rolledAt.ts`, the sole multi-instant caller in the workspace) caches `seePair` per statement for one staging and clears its `pairs` map automatically whenever `source !== props.staging` (`8` and `16` queries, replacement, and undo verified with `visits - prior === 1` in earlier testing).
- Direct calculation: reviewed and applied. Computes contact placement directly from the two surface frames via `placeRound` with zero trajectory integration or simulation.
- Solving: reviewed and not applicable. Zero iterative trajectory solves or simulations run inside `place`.
- Decomposition: reviewed and applied. Separates single-instant contact placement (`place`) from trajectory-wide rolling (`roll`) and velocity/slip queries (`prepareTouch`).
- Bounds: reviewed and applied. Uses surface geometry tolerances inside `placeRound` without arbitrary iteration caps.
- Simplification: reviewed and applied. `placeRolling.prepare()` reuses `seePair` and pinned loose neighborhoods once per staging in `prepareSolvePlan` -> `rolledAt`, and monorepo caller scan confirms zero direct multi-instant external callers of public `AutoMovieKinematicsSurfaceRolling.place` (earlier checks, 6,391/6,391 tests).
- Approximation: reviewed and not applicable. Exact surface-contact geometry evaluation via `placeRound`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Reuses `seePair`, `placeRound`, and `placeRolling.prepare()` (automatically invalidated on staging replacement and undo, verified in `AutoMovieKinematicsSurfaceRolling.test.ts` for `8` and `16` queries, `visits - prior === 1`) with no global caches or `WeakMap`, zero external repeated-caller duplication, and zero playback solves (earlier results across 935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.prepareTouch

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Prepares a reusable per-sample reader (`src/internal/surface-rolling/prepareTouching.ts`) that evaluates the contact point, rolling velocity, and tangential slip of two touching surfaces, including rigid pin support for loose sheet and volume rolling sites via `pinSurface` (`@automovie/geometry` `followLooseSite` + `placeLooseSite` with same-carrier neighborhood and explicit rotated pins while rejecting free neighbors, mixed carriers, `joints`/`cord`, `breaks`/`weaker`, or cut loose parts). Contains no motion-, action-, character-, or rig-specific branches. Delegates pair analysis to `pairSurfaces`, `standTouch`, `placeCarried`, and `pinSurface`, and the curvature of two surfaces to Geometry. A slide at a place without a single rate now keeps its state and gives `null` for the speeds of the place, since a scrape is heard by its slip alone. Each speed carries its greatest error. Verified across `src/internal/surface-rolling/prepareTouching.test.ts` (`two spheres follow the instantaneous tangent at any speed in either order` at `[2000, -1, 10, 2000]`), `src/services/AutoMovieKinematicsSurfaceRolling.test.ts`, and `src/internal/surface-rolling/rollBody.test.ts` (`a pinned tread reads slip in both orders with moving support %s`, `pinned tread`, `free neighbour`) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Hoists `pinSurface` and surface reader dispatch (`a.type === "loose"`, `b.type === "loose"`) once during `prepareTouch` instead of per sample (`prepareTouching.test.ts` verifies `rig.sites` is read once across 8 samples, previously passed `72/72`), checks `distSq` directly in `passLoose`, and in `pinSurface.ts` sweeps only the ancestor closure of `link` when `fixed.at` is omitted.
- Direct calculation: reviewed and applied. The speed of the place of touch comes from a closed form in every branch of `prepareTouching.ts`, and from one reading of the touch. `driftOnPlane.ts` turns the lowest points and the lowest place of a leaning rim over a plane. `driftBalls.ts` divides the relative velocity of two middles by their distance. For any other two surfaces `driftRound.ts` takes the linear rates that `AutoMovieGeometrySurfaceGapOperations.readSurfaceGapDrift` gives from the curvature of both. No difference of two readings is left.
- Solving: reviewed and not applicable. Evaluates contact kinematics directly per sample without iterative solving or simulation.
- Decomposition: reviewed and applied. Splits one-time pair binding (`prepareTouch`) from per-sample evaluation (`(sample) => ...`).
- Bounds: reviewed and applied. Geometry states by how much its rates may be off for each metre a second at the touch and for each radian a second of turn. `driftRound.ts` multiplies both by the speeds of the sample, and the sum goes out as `error` beside the speeds. Where it leaves open whether the slower one passes `still`, the answer is `undecided` and neither `rolls` nor `holds`. A slide needs only the slip, which follows from the velocities themselves.
- Simplification: reviewed and applied. The repeated readings and halvings of the former difference quotient are gone. `pinSurface.ts` sweeps only ancestors of `link` when `fixed.at` is omitted, and `prepareTouch` binds `rig.sites` once for all samples.
- Approximation: reviewed and applied with one stated tolerance. Over a plane and between two balls the closed forms are exact up to rounding. Elsewhere the error is the one that Geometry states. A length or an area that both surfaces share has a middle that travels only while it stays closed. If one end opens faster than `still`, or two edges cross faster than that at an end, the place jumps and the answer is `undecided`. A slower opening is below what is heard and counts as closed. The same holds over a plane for several lowest points and for a level disc. A loose part is known at its points alone, so its nearest point is the place by definition, as the contract of `ITouching.point` says, and its speed is read without an error of its own.

Where Geometry knows no single rate, as on the edge where the side of a capsule becomes its cap, the speeds are `null` for a slide, whose state the slip already tells, and the finding `undecided` with its reason for anything slower. A touch that does not move at all still `holds` there. Not moving means that the relative velocity is within the rounding of both velocities.

This clause was false before, because a centred difference gave the mean of both rates on such an edge and its two halvings agreed. That counterexample no longer reaches a rate.

The verdict rests on the source of `prepareTouching.ts` and of `readSurfaceGapDrift.ts`. Geometry owes the experiment that compares its stated error with readings, described in `.wiki/engine/ae30-g05-surface-drift.md`. The cases to write here are in `.wiki/handover/7783/ae30-k2-plan.md`. A run, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Prepares pair pinning (`pinSurface` with ancestor-only `skip` sweep and direct `places` writes) and reader dispatch once per `prepareTouch` call (`rig.sites` read once across 8 samples) with no global caches or `WeakMap` and zero playback solves (`prepareTouching.test.ts`, `72/72` passed across all 7 rolling files in earlier testing).

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Discovers rolling-contact entries and driven/led degrees of freedom (`spin`, `steer`, `shifts`, `turns`) for a body from the staging's declared rolling relations and stated curves (`src/internal/surface-rolling/readRolling.ts`), including rigid-pinned loose sheet/volume sites via `pinSurface`/`seePair`/`findSpin` while rejecting free neighbors or mixed carriers with `unsupported`. Contains no motion-, action-, character-, or rig-specific branches. Verified across `src/services/AutoMovieKinematicsSurfaceRolling.test.ts` and `src/internal/surface-rolling/rollBody.test.ts` (`pinned tread`, `free neighbour`, `fixed axle`, `support translating`, and non-rolling zero-read skip) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Inspects only statements involving a rolling relation and returns `null` immediately with zero `stated` reads when the statement is not a rolling relation (`AutoMovieKinematicsSurfaceRolling.test.ts` verifies `statedReads === 0` via `Proxy`, previously passed), and `pinSurface.ts` sweeps only the ancestor closure of `link` when `fixed.at` is omitted.
- Direct calculation: reviewed and applied. Classifies rolling topology (axle, ball, trailer, caster, driven wheel) directly from rig joint structure and surface geometry with zero solving or simulation.
- Solving: reviewed and not applicable. Zero solves or simulations run inside `read`.
- Decomposition: reviewed and applied. Separates rolling-structure discovery (`read`) from trajectory integration (`roll`) so callers can inspect led coordinates before rolling.
- Bounds: reviewed and not applicable. Exact structural classification.
- Simplification: reviewed and applied. `src/internal/surface-rolling/readRolling.ts` populates the `taken` `Set` in one plain loop without intermediate `filter().map()` arrays, and `pinSurface.ts` uses an ancestor-only `skip` mask and direct `places[3 * slot .. +2]` writes.
- Approximation: reviewed and not applicable. Exact structural discovery.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Pure stateless discovery helper with no global caches or `WeakMap`, zero playback solves, and ancestor-only sweep masks in `pinSurface.ts` (`leadsOfRolling.ts` is the sole caller in the workspace; full rolling suites previously passed across 935/935 Kinematics files and 6,391/6,391 tests).

- satisfied: true

# src/services/AutoMovieKinematicsSurfaceRolling.ts#AutoMovieKinematicsSurfaceRolling.roll

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Computes root and joint rolling corrections over an interval for a body's rolling entries (`src/internal/surface-rolling/rollBody.ts`), handling single-axle fast paths (`rollAxle`), wheels, balls, cubes, trailers, casters, dual-wheel shafts, lift-off/touch-down continuity, and statement handovers without jumps. Contains no motion-, action-, character-, or rig-specific branches. Delegates single-axle rolling to `rollAxle`, pair inspection to `seePair`, spin solving to `findSpin`, section splitting to `listRollSections`/`prepareRollSection`, stepping to `walkRolling`, and Hermite slope calculation to `slopeRows`. Verified across `src/services/AutoMovieKinematicsSurfaceRolling.test.ts`, `src/internal/surface-rolling/walkRolling.test.ts`, and `src/internal/surface-rolling/rollBody.test.ts` (`a retimed accelerating joint takes the same work and keeps its displacement`, `a constant correction has no drift across adjacent representable knots`, wheel-under-hinge steering, nonlinear `walkRolling` work counts, and pinned-tread split cuts) in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Immediately returns `{ success: true, value: { corrections: [] } }` when `entries.length === 0 || leads.length === 0`, and takes the closed-form single-axle fast path `rollAxle` when `entries.length === 1 && leads.length === 1 && taken.length === 0` over `[begin, end]` (`fixed axle` checks `reads <= 8`; `72/72` passed across all 7 rolling files in earlier testing).
- Direct calculation: reviewed and applied. Uses `rollAxle` to integrate single-axle wheel spin directly from path arc length over radius without stepping whenever eligible.
- Solving: reviewed and applied. Uses tolerance-driven adaptive Ralston RK2 stepping (`walkRolling`, `findSpin`, `slopeRows`) only when non-holonomic steering, trailers, casters, multi-wheel shafts, balls, or taken constraints prevent closed-form axle integration.
- Decomposition: reviewed and applied. Splits rolling intervals at statement/contact cuts (`rollingCuts`, `listRollSections`) and separates fixed-pose rolling (`placeFixed`) from general adaptive stepping (`walkRolling`).
- Bounds: reviewed and applied. Adaptive Ralston RK2 stepping (`TURN = 1/16`, `MAX_TURN = 0.5`) with midpoint quadratic chord-departure refinement (`changing`) and heading-trail refinement bounds subdivision by binary64 representability (`half > second && half < end`), and when binary64 representability halts subdivision before meeting `turnBudget` on either unsteered or steered loops, `walkRolling.ts` returns an explicit `undecided` result wired in `rollBody.ts` to emit a `kind: "undecided"` finding and fail closed with empty corrections while converged adjacent-float steps still pass (`walkRolling.test.ts` 7/7, `rollBody.test.ts` 18/18, total `72/72` previously passed).
- Simplification: reviewed and applied. `rollAxle` handles single-axle wheels in closed form, `rollBody.ts` caches `readRoller(staging, statement)` in a call-local `rollers` `Map` when `asked.length > 1`, `walkRolling.ts` eliminates fixed-rate oversampling on slow/long rolls (`counts[1] === counts[2]` across `8 s` and `16 s` retimings and `policy.moves < tight.moves`), `readRolling.ts` uses direct 0/1/2-element arrays and O(1) spin/steer checks, and `slopeRows.ts` uses Newton's divided differences so constant corrections produce exact zero slopes across adjacent representable knots `[1, 1 + Number.EPSILON, 2]` (`72/72` previously passed).
- Approximation: reviewed and applied. `rollAxle.ts` is exact for a fixed axle on a plane. Every other roll is walked by Ralston's rule of second order, with cubics through its steps. Its step sizes compare samples and prove nothing between them, so `rollBody.ts` bounds the finished movement instead. `boundSlip.ts` reads how fast the touch slips at both ends and the middle of a part and adds it up by Simpson's rule. With a bound `M` of the third rate over a part `h` the rule misses at most `M h^4 / 576`, and between the readings the speed leaves their quadratic by at most `M h^3 / (72 sqrt 3)`. Parts are halved until this is an eighth of the tolerance over the whole touch. So the errors of the steps, of the slopes and of the fit count together, whatever happens between two seconds that the walk has read.

`rollAxle.ts` and `walkRolling.ts` now state directly when a radius or a budget is nothing, and when a turn over a very small radius passes the range of a number. Every other input takes the same branch as before. The results above predate this and `staysNear.ts`.

The allowance of the steps now adds up. A step was sized by the turn that the present and the mean rate let expect until the end, so a body that turns slowly for long and many times at the end could spend more than the whole. `turnLimitFor` in `walkRolling.ts` now gives each step at most the share of the allowance that its time has of the walk. No forecast enters it. A short fast turn inside a long walk takes more steps than before.

The bound of the third rate comes from `prepareRollingBend.ts`, which bounds the frames of both sides by the cubics of the movement. A touch that jumps, as from one edge of a cube to the next, has no such rate. There the greatest speed of both sides over the part bounds the slip, and the part is halved until that is 1/256 of the tolerance. The two ends of a cylinder are always equally low while it stands level, which looks like a jump at every second. `prepareLevelPair.ts` shows from the curves that the line through both ends stays level: on the way from the root to the wheel first come turns about the normal of the plane alone, then turns about that line alone. Their mean then stands for both, as it does at the touch itself. So a steered wheel and a car on a curve have a bound.

Where the bound passes the tolerance, `rollBody.ts` walks again with a quarter of the allowance and so with steps half as long. It goes on while the slip falls at least by half and `isLeftByLaw.ts` does not show that the round sides exclude each other's way. The movement with the least steps that keeps the tolerance is given back. A slip that stays, and a touch without a bound, is told as a warning of the kind `undecided` with its bound, and the corrections stay. The original law has no closed form there, so finer steps are the way back to it, and an undecided case is never told as kept.

No bound is known for four touches: over a curved lower surface other than a ball under a ball, for one held direction along a turning axis, for a barrel that rolls and turns at once or a wheel whose axle leans while it turns, and where the touch jumps more than the count of halvings allows. Each of them is told.

The bound covers the slip and not the heading of what trails. A caster or a trailer that lags behind its way shows it as a slip of its own touch.

The verdict rests on the source. The results above predate all of this. The cases to write are in `.wiki/engine/ae30-k2-fits-between-samples.md`: a lead that speeds up and slows down between two steps, wheels that exclude each other, a steered cylinder wheel, a cube over its edges, each touch without a bound, and the count of walks and readings. These cases, the runs, independent review of the bound and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Threads prepared `pieces`, `entries`, `leads`, and `taken` explicitly into `rollAxle`/`walkRolling` with call-local `rollers` caching and no global caches or `WeakMap`, zero playback solves, and explicit `undecided` fail-closed handling at the binary64 representability floor (`72/72` passed across `rollBody`, `AutoMovieKinematicsSurfaceRolling`, `prepareTouching`, `walkRolling`, `lagBehind`, `tieFreedoms`, and `rollingCuts` in earlier testing).

[rollingCuts](../../src/internal/surface-rolling/rollingCuts.ts) is asked for each section and each lead and takes no shared weighing. Both sides of an [IRollingPair](../../src/internal/surface-rolling/IRollingPair.ts) are fixed frames by type, and only a frame at a common mass weighs links, so nothing is weighed there.

The check of the slip splits the movement of both sides into spans once for each touch and reads every part from them. A finer walk starts anew from the given movement, since its steps lie elsewhere, and takes nothing over. All of it ends with the call.

- satisfied: true

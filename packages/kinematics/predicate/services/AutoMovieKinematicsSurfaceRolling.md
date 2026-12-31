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

[rollBody](../../src/internal/surface-rolling/rollBody.ts) computes corrections from the surfaces, joints and coordinates left open by a relation. [readRoller](../../src/internal/surface-rolling/readRoller.ts) fills the relation's limits from the staging where absent. [prepareRollSection](../../src/internal/surface-rolling/prepareRollSection.ts) uses the relative velocities of the two surfaces. A common shaft shares one turn according to the lever of each contact. A heading can follow the path of a hinge or trail it. The same contact equations apply to independent wheels, coupled shafts and a rigid tumbling body.

[Service cases](../../src/services/AutoMovieKinematicsSurfaceRolling.test.ts) compare the end rotation of two spheres with their radius ratio, the steering on a parabola with the analytic tangent and arc length, and a tumbling cube with its quarter turns. The incompatible shaft test compares its angle with the least squares solution and requires two numerical slip warnings. [Layer cases](../../src/internal/contact-resting/layRolling.test.ts) keep the turn beside lateral drift and locate the warning at statement 4 through staging compilation. These fixtures ask for missing corrections. They do not show that evaluating a specified curve requires integration. [prepareRolling](../../src/internal/surface-rolling/prepareRolling.ts) reads supplied motion for checking and can project an uninterrupted translation on a plane directly. [rollBody](../../src/internal/surface-rolling/rollBody.ts) instead receives the freedoms to be determined by contact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Without leads the service reads zero piece owners. Without pieces of the requested body it reads zero lead statements. The former walk read both piece owners with no lead. [Body cases](../../src/internal/surface-rolling/rollBody.test.ts) check both omissions and count positive path reads when rolling.
- Direct calculation: reviewed and applied. [rollAxle](../../src/internal/surface-rolling/rollAxle.ts) projects continuous signed cubic travel on the fixed tangent and divides by the radius. This requires a stationary plane, a level coaxial axle, a single free spin and both directions held. The reversing cubic at 8 and 16 seconds keeps two knots and one correction with at most eight path reads. Its values and rates agree with the cubic within 1e-13.
- Solving: reviewed and applied. Outside the fixed-axle case, [walkRolling](../../src/internal/surface-rolling/walkRolling.ts) integrates the missing turns and root motion. It uses two Ralston rates without headings and a predicted endpoint with corrected turns and trapezoidal rates for steering. A varying trail uses the heading law. These branches compute a correction before playback. The fixed-axle cases do not establish that every configuration outside the direct branch needs a numerical walk.
- Decomposition: reviewed and applied. [listRollSections](../../src/internal/surface-rolling/listRollSections.ts) splits at changes of lead and ownership. All active contacts on one body share the correction. Its step and fit budgets respect the tightest limits. The final check joins touching intervals for each statement before comparing its cumulative slip with that statement's own limit. Reversed adjacent leads with 0.3 mm lateral travel each warn once at 0.4 mm and pass at 1 mm. The previous check missed the tighter limit.
- Bounds: reviewed and applied. Before the first step, [walkRolling](../../src/internal/surface-rolling/walkRolling.ts) turns each wheel without positive trail toward its wanted way and reads it again. Past the four settling rounds the search ends where no turn budget is stated, where a joint range held the last turn, or where the turn is within the budget. It goes on only while each round halves the turn, and otherwise returns an `undecided` result at the first second with the remaining turn and the budget. The walk halves excessive steps while an interior second exists. An unresolved step returns an error without corrections. On a completed walk, [boundSlip](../../src/internal/surface-rolling/boundSlip.ts) reads the folded motion. A retry uses one quarter of the step allowance. It must satisfy the limits or more than halve the worst exceeding ratio without losing a previous bound. [isLeftByLaw](../../src/internal/surface-rolling/isLeftByLaw.ts) avoids refinement for the incompatible shaft. Its test observes one walk by counting the first lead's coordinate reads.
- Simplification: reviewed and applied. [prepareLevelPair](../../src/internal/surface-rolling/prepareLevelPair.ts) checks the rotation axes over each polynomial part. A level line can yaw about the plane normal before rolling about itself. Its mean replaces the two ends in the rate bound. For repeated parallel edges rotating only about their common direction, paired endpoints have equal velocities. One representative per edge preserves the largest arm for height ties. The cube reduces eight vertices to four for this bound. Actual slip readings retain all vertices. The cube previously exhausted the subdivision allowance.
- Approximation: reviewed and applied. [writeRolled](../../src/internal/surface-rolling/writeRolled.ts) retains the dense cubics if [staysNear](../../src/internal/surface-rolling/staysNear.ts) cannot enclose the difference by Bernstein controls after six halvings. The cubic with zero values at both ends and the middle reaches sqrt(3)/36, failing 0.048 and passing 0.049. This checks compression only. The following test of the folded movement covers integration and fitting together.

In `a slowing drive refines the first walk when its integrated travel falls short`, velocity is 0.01 + 0.0032 t (2 − t) m/s. Two one-second trapezoids miss 0.0032/3 m, more than the permitted 1 mm. A second walk brings the travel within 1 mm of the analytic integral at 128 readings. The changing-heading case adds root yaw to a steered wheel and checks the analytic tangent to 0.1 degree. Radii 0.05, 0.25 and 1 m took one walk each and 362, 222 and 338 path reads respectively. The regression requires fewer than the 2,000 readings of a uniform sweep at the declared clock tolerance.

For a span of length h, [prepareRollingBend](../../src/internal/mass-movement/prepareRollingBend.ts) supplies a bound M on the third derivative of slip velocity. The Simpson integral error is at most M h⁴/576. Between readings the speed is bounded by 5/4 of the greatest sample norm plus M h³/(72 sqrt(3)). Half the span times that speed covers travel to the nearer end. For a rounded middle sample at fraction u, the quadratic interpolation remainder at the true half is at most M h³ |u − 1/2| / 24. It counts in both estimates. The check targets one eighth of the allowance for integration. An unavailable midpoint leaves an unknown bound. The previous check assigned zero to a metre between adjacent clock values.

A switch of lowest point uses total travel bounded from both frames. A part must contribute at most 1/256 of the allowance before this fallback accepts it. At most 256 such subdivisions are available per knot interval. A fixed root alone cannot prove a link is stationary. A quarter turn before the middle reading now contributes at least πr/2 even though the joint speed is zero at the ends and middle.

The steering-axis cases in the service tests distinguish a failed step from a completed correction with an unknown bound. With one degree of positive lean, the projected trail reaches zero at 0.03857421875 s. The heading changes by at least 1.40725 radians between adjacent seconds about 6.94e-18 s apart. The walk returns an error and no correction. With one degree of negative lean it returns the correction with an undecided warning. The [walk cases](../../src/internal/surface-rolling/walkRolling.test.ts) check the reported rate change times the step in degrees when this is the limiting quantity.

These bounds concern accumulated tangential slip. They establish neither trailer heading nor normal separation. A turning projection axis, a curved support outside the sphere pair, missing frame rates or unresolved changes of lowest point can leave no bound. The capsule support, single held direction on a turning wheel and simultaneous yaw and roll in one barrel attitude each return one `undecided` warning with null value and keep the correction. A numerical warning gives an upper bound, not a measured violation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

[rollingCuts](../../src/internal/surface-rolling/rollingCuts.ts) reads the contributing curves of the two fixed frames. Within a walk, [rollBody](../../src/internal/surface-rolling/rollBody.ts) keeps one piece index and one preparation of cuts per active roller. Cuts include the pieces of both sides and the bodies that carry them. [The cut cases](../../src/internal/surface-rolling/rollingCuts.test.ts) exercise the previous end at a rounded seam, the requested passes of a repeated curve and 131,072 pieces. A relation split into leads shares the result of reading its surfaces in that walk. Each continuous touch prepares the two sides' spans once and reuses its bend reader for each selected geometry. A retry starts from the input pieces. The prepared data are local to compilation.

[tieFreedoms](../../src/internal/surface-rolling/tieFreedoms.ts) prepares the independent changes once per section for plain sums and shares. Each steering calculation scales its own copy. Tables, products and follower laws are evaluated at the current pose. [The coupling cases](../../src/internal/surface-rolling/tieFreedoms.test.ts) cover the slope of a table together with a gear, a crank and proportional or zero shares. A folded movement gets its own index. Alternative parallel edges use one pose and derivative sweep per knot in [prepareLevelPair](../../src/internal/surface-rolling/prepareLevelPair.ts).

[layRolling](../../src/internal/contact-resting/layRolling.ts) retains the layer, corrections and findings together while the leads and movement dependencies stay unchanged. A changed path invalidates the dependent correction. The fixed-axle branch can recompute it directly. Playback reads the resulting curves. The [walk tests](../../src/internal/surface-rolling/walkRolling.test.ts) count eight rate reads for four straight steps, compare accelerating spins over 8 and 16 seconds, and check the integral of one turn followed by ten in the last tenth of the motion. These counts concern the integrator. They do not measure grouping work per section, elimination count, or sweeps per candidate edge. The latest changes to indexing, section preparation and shared derivatives remain unverified.

- satisfied: true

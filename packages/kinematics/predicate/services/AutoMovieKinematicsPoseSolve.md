# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.bind

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`bind()` returns `solve` so direct callers can change a typed array between requests. Only `bind({ kept: true })` calls `src/internal/pose-solve/solvePose.ts#prepare`. It shares immutable rig layouts and a single settled reading within one play. It makes no choice by rig or motion. The public `AutoMovieKinematicsPoseSolve.test.ts` and `solvePose.reread.test.ts` exercise a moving target, a cost edit and reentrant calls. Both files passed in an earlier 116-test Kinematics selection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Binding performs zero searches. In `solvePose.work.test.ts` the first cold query runs positive search rounds. A matching rate request runs zero search rounds and still returns rates.
- Direct calculation: reviewed and applied. On a match, `perform` takes the previous state directly and computes the requested rates. An unmatched zero-round query reads its own problem.
- Solving: reviewed and delegated to `solvePose`. The wrapper has no independent constraints to solve or simulate.
- Decomposition: reviewed and applied. A rig identity selects its layout. A separate entry holds only the last reusable problem and state.
- Bounds: reviewed and applied. `reuse` compares side, instant, reach callback, staging with matching rig identities, all 16 fields in `sameInputs` and the pose produced by `beginPose`. A change of passing flags or requested rate bounds can reuse the position.
- Simplification: reviewed and applied. `solvePose.reread.test.ts` counts one reach read and one cover read for each series of four and eight distinct poses. `solvePose.work.test.ts` counts one layout through repeat, edit and undo. Each of the two direct controls builds another layout.
- Approximation: reviewed and inapplicable. Reuse requires exact equality. The tests compare returned poses and ordered answers with fresh solves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The closure clears its last reading before entering the solver and calls the direct solver on reentry. It retains only a met state with no problem or state findings. A failed call cannot supply the next reading. An earlier check included `solvePose.reread.test.ts` and `solvePose.work.test.ts`. Changing the shoulder mark and undoing it gave the same complete results as fresh solves. Reordered passing flags and a separately wrapped staging shared one layout. Binding supplies compilation callbacks only. It adds no path construction or pose solve to playback.

- satisfied: true

# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/pose-solve/solvePose.ts` takes one part, clock instant and side. `stateProblem` identifies the movable roots and joint coordinates. `searchPose` seeks their positions, `answerPose` reports each wish and `rateOfPose` computes requested velocities. The solver uses the caller's constraints, rig, poses and weights. The public service tests cover opposed wishes, unrelated bodies in contact, a 200-hinge chain, an excavator and a moving target. All three `AutoMovieKinematicsPoseSolve*.test.ts` files passed in an earlier 116-test Kinematics selection.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

`src/services/AutoMovieKinematicsPoseSolve.test.ts#the stronger of two wishes is met, and the weaker one misses only what is left` swaps the stronger wish on two points separated by 0.5 m with a 0.3 m final link. This controls rank preservation when a direct construction cannot serve both. For 8 and 16 pins the generated case `%i position pins determine a proper root turn in one placement` in [tryDirect.distance.test.ts](../../src/internal/pose-solve/tryDirect.distance.test.ts) checks the actual pin coordinates and rejects a reflected arrangement. A reversed baseline remains a separate proof obligation.

In an earlier version, a noncollinear pin triangle could still require a search when the target baseline opposed the local baseline. The usual swing quaternion has scalar part 1 + cos θ and vanishes at a half turn. The triangle normal still fixes a proper rotation. This was a missed direct solution in Kinematics.

The [public solve](../../src/services/AutoMovieKinematicsPoseSolve.ts) enters [perform](../../src/internal/pose-solve/solvePose.ts) through the direct service or the bound callback. [searchFrom and aimRoot](../../src/internal/pose-solve/searchPose.ts) try the pin construction for a missed, open problem with one free root, six freedoms and no joint constraints, additions, masses, solids or root reach bound. [aimPins](../../src/internal/pose-solve/aimPins.ts) requires one wish rank, at least three fixed-site position holds, no surface and a usable triangle. A collinear set leaves roll undecided. It gets no invented orientation.

- Demand: reviewed and applied. `rateOfPose` checks all participating bodies for rates and velocities before asking `holdMissed` which stronger bounds oppose the first missed wish. The resulting reaction affects the tangent only. Settled poses retain the `holdPose` loads for `listLimits`. The new `rateOfPose.test.ts` control counted zero reads of the misses for a position and one for the rate query or eager control.
- Direct calculation: reviewed and applied. In `src/internal/pose-solve/searchPose.ts`, no freedoms or no rounds returns the initial reading. An unmet wish on an open chain can enter `aimRoot` or `aimHinge`. A complete frame fixes the root after removal of its local transform. An attitude alone leaves the preferred translation intact. For one independent hinge, `aimTurn.ts` intersects closed arcs from projected positions, squared distances and direction cosines. An ambiguous branch or unsupported measure returns to the ordinary search. No missed row is proved impossible by rejection of a construction.
- Solving: reviewed and applied. The remaining root shifts, rotations and joint coordinates share a constrained step. `stepRanks` keeps the order of the original wishes. `rateOfPose` can repeat its linear solve on a change of tangent or a violated rate bound. The request concerns a single instant and requires no time integration.
- Decomposition: reviewed and applied. The caller supplies one coupled part. The public coordinate exclusion test preserves the value of a coordinate outside that part exactly. Joint costs and shared contacts change the solution within it.
- Bounds: reviewed and applied. `answerPose.ts` accepts a normalized error at most one. `MET.ts` sets the step target to 0.1 and `SETTLED.ts` sets the direct construction threshold to 0.0001. `aimTurn` intersects the allowed travel with one revolution each way from the preferred pose, opening intervals before closing equal endpoints. A farther periodic copy cannot improve the cost under its zero-offset and no-comfort conditions. `searchPose` compares an exhausted or stalled trial with the initial ranked state. Up to three subsequent `heldShift` corrections require ranked improvement, no new state findings and preservation of held positions and turns by `keepsPins`. A miss without proof or settlement stays undecided.
- Simplification: reviewed and applied. An in-memory counter at `holdMissed` used a one-metre arm and a three-metre target. In an earlier comparison, four and eight position-only queries triggered four and eight calls. After the change, both triggered zero. Queries with rates kept four and eight calls. Both runs reported the same impossible reach with 1.999999999999 m remaining.
- Approximation: reviewed and applied. `readState` measures each candidate on the original geometry. `curveRows` uses `addAngleCurve` for angular curvature where the derivative exists. `addAngleCurve.test.ts` checks every entry of three six-by-six matrices against centred slope differences within 0.00001. Two competing cones settle in fewer than 20 rounds with the stronger one met and the weaker miss within 0.11° of the angular separation less both cone widths.

In earlier testing, 72 of 73 tests passed. An exact contact produced reversed step bounds and left the body at zero. `poseRow` now aims at the midpoint of crossed bounds while `rowError` keeps the worse endpoint for scoring. The earlier clearance run passed 133 selected checks. In `tryDirect.distance.test.ts`, both travel directions reached the opposing face within 1 mm of ±0.3 m. The public solve reported the touch as met, the weaker movement as missed and no diagnostic errors or warnings.

In `solveSpan.test.ts` a fold at 180° already met the step threshold at a gap of 0.25 mm. A further correction moved the first joint from 0° to 170°. `searchPose.projectContacts` now accepts the initial fold only if it has no findings, meets every row within a tenth of tolerance, improves the ranked pose and passes `clearSweep` from the known opening. An earlier check passed 115 tests in ten files. Openings of 120° and 102° admitted the fold with zero repeat solves. Openings of 0° and 101° required one new solve and rejected the fold. A gap of 1 mm failed the tighter step threshold. The same run checked a missing opening, direct steps, ranked steps and search termination.

After the fold change, an earlier check passed 127 tests across 20 files. It included all three public pose suites and the rate, reuse, contact, distance and tandem checks in the pose and target solvers.

In the frozen frame test, a half turn and a 0.4 m translation exhausted 20 rounds and left a 20 mm miss. A single exact frame hold fixes the pose of an otherwise free root. `searchPose.aimRoot` removes the local frame from the target and checks the result against every rank. It leaves partial holds, moving references, mass demands, clearance and bounded travel to the ordinary search. An earlier check passed 132 tests in six files. In `tryDirect.distance.test.ts` an offset site reached the pin from either side of the relation with one round available. In an earlier check, another 134 tests passed in 27 files, including search limits, rate queries, cold and reused poses, and contact and distance cases.

For a complete frame hold, `holdTarget` composes the declared rotation vector with the first frame, or removes it from the second when the first moves. The translation then uses the resulting first frame. A single free hinge can also use a fixed frame outside its moving subtree. Both direct answers go through `readState` on the original rows. The rest of the chain stays fixed. For an unresolved search, `searchPose` compares the original ranked posture with the last trial even when the search stalled.

When only an attitude is specified, turning an offset site must leave a free root at its preferred position. A point on a hinge axis has no radial direction, but the rotation from its present attitude to the requested one still determines a signed angle about that axis. The added controls in `tryDirect.distance.test.ts` ask for ±125° with the pivot on either side of the relation and require a contradictory position to remain visible. These controls have not run.

An earlier check included `tryDirect.distance.test.ts`. A 90° relative turn about X on a stand turned 90° about Z placed the offset site in either direction in zero rounds. With one free hinge, both 0.25 m and 1 m links required zero rounds and the closed coordinate stayed at zero. Opening both hinges required a search. The run had two separate failures in `settleKept.test.ts`. The earlier pose run passed 103 selected cases across ten files, with one case outside the selection. The later controls for kept turns, failed trial readings and preservation of an already held attitude, the integrated walking replay and independent review remain open.

`src/internal/pose-solve/aimPins.ts` now chooses the longest baseline from the first site and the greatest perpendicular height before placing any world target. Previously a distinct collinear set with a long baseline placed two targets before rejecting the triangle. The new construction makes zero `holdTarget` calls in that case, two for a mismatched baseline with readable endpoints and three for a usable triangle. For n eligible pins the six-direction eligibility check falls from 2n + 3 calls to n. These counts follow from the two loops and exclude the initial state, final reading and fallback search.

The relative height guard rejects a triangle whose height is at most √ε times the baseline length. For unit baseline u, target direction v and unit local normal n, a half turn around n maps u to −u and preserves n. When 1 + u·v ≤ √ε, the residual swing therefore uses v × u and 1 − u·v. At exact opposition this swing is the identity. The roll about v then aligns the normals. This branch adds one quaternion product for alignment and no extra target placements. The threshold selects a formula, never a looser tolerance.

[readState](../../src/internal/pose-solve/readState.ts) checks every rank, including pins outside the triangle. A finding or any normalized miss above [SETTLED](../../src/internal/pose-solve/SETTLED.ts) returns control to ordinary search. An accepted candidate takes zero search rounds. [perform](../../src/internal/pose-solve/solvePose.ts) measures any equivalent turn chosen by `turnNearer` and still calls [answerPose](../../src/internal/pose-solve/answerPose.ts) and [rateOfPose](../../src/internal/pose-solve/rateOfPose.ts). The result uses the original constraints, without fitting or time integration.

The kept callback shares [rig layouts](../../src/internal/pose-solve/preparePoseRig.ts) for reach, coordinate links, three-axis alternatives, covers, loops and comfort. [findJoints](../../src/internal/pose-solve/findJoints.ts) binds the current columns and reports failed covers. The ordinary direct callback and a mismatched zero-round question rebuild their own problem. [The layout controls](../../src/internal/pose-solve/solvePose.reread.test.ts) and [the warm, edit and undo controls](../../src/internal/pose-solve/solvePose.work.test.ts) cover this distinction.

[The direct pose cases](../../src/internal/pose-solve/tryDirect.distance.test.ts) call the public solve with 8 and 16 pins and require zero search rounds, all three position components per pin and a miss for a reflected layout. They also cover tangent arcs, the single admissible negative hinge branch and a contradictory position and turn. A half turn of a complete frame does not establish the opposing-baseline result for position-only pins. The placement counts above are from source. Exact and near opposition, rejected triangles, reflected and extra pins, [the public pose suite](../../src/services/AutoMovieKinematicsPoseSolve.test.ts), [target consumers](../../src/internal/target-solving/solveMoment.ts) and [frame additions](../../src/internal/motion-addition/raiseFrames.ts) still need same-revision results and independent review. The implementation assignment excluded running checks.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`solve` keeps no state between calls. The caller can supply reach bounds, a former pose or a guess. For immutable input, `bind` retains the layout and checks the last reading before reuse. An earlier check included `solvePose.work.test.ts` and `solvePose.reread.test.ts`. A direct solve rebuilt the layout. A matching rate request reused it with zero search rounds and matched fresh answers. A changed request and its undo matched fresh results including findings. The service runs during compilation and registers no playback callback.

- satisfied: true

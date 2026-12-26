# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the link solids and relation rules of the rigs, the gaps of the statements and the played movement. The call path has 381 declarations in 214 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

A cylinder is replaced by a prism of 64 sides (packages/physics/src/internal/clearance/CYLINDER_SIDES.ts), which stands out by 0.12 percent of the radius at any size and is not derived from the declared tolerance, and the box trees name no published method. Repair: derive the sides from the tolerance and the radius, and cite the tree construction.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/clearance-measuring/prepareSolids.ts:12-30`): stateless single-pass preparation of declared rig solids and self-clearance rules in deterministic rig/link order with no frame-rate sampling and no pruning; forwards every error and warning from `AutoMoviePhysicsClearancePreparing.prepare` via `answerWith` without dropping faults. Covered by `packages/kinematics/src/internal/clearance-measuring/boundApartLinks.test.ts` and `AutoMovieKinematicsClearanceMeasuring.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/clearance-measuring/boundApartLinks.test.ts` (2 cases), `packages/kinematics/src/internal/pose-solve/pairRows.test.ts` (3 cases), `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` (13 cases). Since CI commit d7d2963f66, its test file changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the link solids and relation rules of the rigs, the gaps of the statements and the played movement. The call path has 2146 declarations in 1267 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`internal/clearance-measuring/provePlaced.ts` hands every pair to `AutoMoviePhysicsClearanceProof.prove`, which halves a time until the travel or the width of the gap between its two ends proves it, seen from the last link that carries both. The time is cut where a place jumps, and both sides of the cut are read. Begin and end of a breach are told within the declared time tolerance. A time that no proof covers is `untested`.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

The greatest number of poses of one proof follows from the time and its tolerance (`mostPoses`). A pair that needs more is `untested` over the rest and never called clear. The origins of the numerical limits above still need review.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

All pairs of one slack share the poses of one proof, and what carries both sides of a pair adds none. `commonCarrier.test.ts` counts the placed bodies on a two-legged body, a four-legged one and a machine: as many at 4 m/s as at rest, and fewer than the time has pictures.

Bodies placed for one call over 2 s at tolerances of 5 mm and 1 ms, with the readings between pictures that this proof replaced and with the proof. "Beside another" has a second body near the way.

| Body | At rest | At 4 m/s | At 4 m/s beside another |
| --- | --- | --- | --- |
| Two legs | 1709 to 17 | 2324 to 17 | 4648 to 34 |
| Four legs | 1671 to 9 | 2277 to 9 | 5066 to 24 |
| Excavator | 9 to 5 | 36 to 5 | 2246 to 274 |

One to three pairs of each case ended `untested` before, and none does now. No second is placed twice by one proof. In the last case 135 seconds are placed for two bodies, and 127 and 125 of them are read for the two pairs that touch from 0.58 to 1.42 s. Inside a breach the proof halves the time until the travel alone shows that all of it lies below the gap, at 4 m/s down to 0.0078 s. Two sides that stay in touch while they slide past each other are therefore read more often than they need, so least work is not shown there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` (13 cases). Since CI commit d7d2963f66, 23 files of the call path, such as `packages/kinematics/src/internal/clearance-measuring/measureClearances.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the link solids and relation rules of the rigs, the gaps of the statements and the played movement. The call path has 2075 declarations in 1232 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The prepared reader partitions by changes in pair law and movement pieces. `readerCuts.ts` contributes component reversals and curve knots, including repeated passes, to the way search.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

The remaining question is whether the observation schedule can omit work at the stated tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The stage-only request from `findDepartures` constructs the same pair table and schedule without preparing any link travel. A point reader asks for placements alone. It shares adjacent placements within one law only when the ordered bodies, holders and absolute curves match, with no detached link or previous finding. The last second of each positive span still reads from the left. An isolated instant gets its own findings. The 32-piece control checks zero preparations for the schedule and one across the point reads. A single point in a long movement with many different paths still prepares all distinct spans, so minimal work for a partial window remains unproven.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` (13 cases). Since CI commit d7d2963f66, 15 files of the call path, such as `packages/kinematics/src/internal/staging-reporting/pairLaw.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the named pairs, the second and side, and the movement with its rigs. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Two links are near while the room between their balls is no wider than both balls. `pairsNear.ts` places their centres on the selected side of the cut. A named pair remains eligible at any distance and keeps the greater of the declared and requested gaps. This point reading builds no bounds on travel.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

In `internal/clearance-measuring/prepareReader.ts`, each span and isolated cut retains the errors and warnings of `LinkTravel.prepare` together with the travel. `pairsNear.ts` evaluates the selected side and returns the findings beside the available pairs. `internal/target-solving/solidsAt.ts` passes them to the solve at that second. The missing-travel regression in `AutoMovieKinematicsClearanceMeasuring.test.ts` reads the instant, a different second and the instant again. It checks the remaining pair and the producer, kind, path and affected body of the finding each time. Both this test and the named-gap control passed in the focused local run.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

It is read through `ClearanceMeasuring.read` in `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`. That test file and files of this call path changed since CI commit d7d2963f66 (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.during

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the interval and the table of gaps that the rigs and statements give. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: of the stretches that the stated gaps cut the time into, those that overlap the interval are listed, each with the pairs of links that count in it (`listStages.ts`). It computes no number.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It only selects from the prepared table, which it does not change, and drops no declared part.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

It is read through `ClearanceMeasuring.read` in `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`. That test file and files of this call path changed since CI commit d7d2963f66 (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.seconds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The inputs are the interval, active laws and cubic components of the movement, including detached links. The same test for stationary points applies to every component in every pass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`internal/clearance-measuring/readerCuts.ts` uses the derivative roots from `cubicTurns` and the boundaries of every active cubic and pair law. `seenSeconds` includes the midpoint between consecutive cuts and the required picture times. The focused regression found the 5 ms reversal and 13 ms change within 20 ms. This alone does not demonstrate a tolerance bound on motion between observations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The reader collects cuts only for a requested observation schedule and retains them for that movement. The required picture times remain observations. Whether all additional midpoints are necessary at the requested tolerance is still unverified.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

It is read through `ClearanceMeasuring.read` in `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts`. That test file and files of this call path changed since CI commit d7d2963f66 (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

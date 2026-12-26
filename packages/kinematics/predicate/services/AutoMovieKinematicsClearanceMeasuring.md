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

In `internal/clearance-measuring/samplePlaced.ts`, conservative advancement divides the available gap by a bound on relative speed. Brackets use the declared time resolution and the gap slack at that speed. Steps beyond a one-sided certificate require a two-sided bound or subdivision. Missing speed bounds leave clearance undecided unless a sampled distance witnesses a breach.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

An advance beyond the one-sided certificate stops at the next picture if it comes sooner. Picture observations are independent of the subdivision budget. `round2AuditGuards.test.ts` requires two distinct dips after a plateau. `samplePlaced.test.ts` checks all 19 pictures of a grazing interval with a late breach and allows at most 64 additional placements, the per-pair subdivision budget. The origins of the remaining numerical limits still need review.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`samplePlaced` selects due pairs from one prepared reader, keeping request order and the original gaps. `placeUnits` prepares each ancestor’s rate and travel only as requested within the current span. The branch, moving-pair and empty-work tests count coordinate and geometry reads separately from the sampled distances.

The 12-pair approach in `samplePlaced.test.ts` needed 25 placements with the inherited sampling changes. Computing each dyadic grid point from its origin reduced this to 22 under the same limit of 24. Required pictures are retained as observations in uncertified spans. These probes do not establish least work for every speed bound and rig.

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

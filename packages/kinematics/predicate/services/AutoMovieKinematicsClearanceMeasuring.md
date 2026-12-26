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

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `samplePlaced` (packages/kinematics/src/internal/clearance-measuring/samplePlaced.ts). Repair: derive keys and checks from the motion and its tolerance.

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

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `seenSeconds` (packages/kinematics/src/internal/motion-measuring/seenSeconds.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsClearanceMeasuring.test.ts` (13 cases). Since CI commit d7d2963f66, 15 files of the call path, such as `packages/kinematics/src/internal/staging-reporting/pairLaw.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsClearanceMeasuring.ts#AutoMovieKinematicsClearanceMeasuring.IReader.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the named pairs, the second and side, and the movement with its rigs. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The nearness rule is stated (two links are near while the room between their balls is no wider than both balls, `pairsNear.ts`), and `LinkTravel.prepare`'s covered-way bounds cite de Boor (2001) via `@reference` in `staged-motion/wayOver.ts` (`2c5dbc15ba`) and `packages/geometry/src/internal/cubic-piece/cubicTravel.ts` (`a89d772a9c`).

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

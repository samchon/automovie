# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.set

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the moments, durations and ways of the staging and the limits of the rigs. The call path has 3568 declarations in 2116 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

For joints composed with a fastest pace, `path-playing/composeWay.ts` checks the speed and acceleration of the output cubic. `fitJointPiece` fits two monotone velocity ramps when the given end states and duration permit them. When a velocity extremum is required it uses the fixed-time parabolic interpolant of Hauser and Ng-Thow-Hing, with a cruise at the speed limit if needed. The difference from the cubic and its composition error share the coordinate allowance. An already conflicting clock cannot be made feasible by interpolation.

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 70 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `coverWay` (packages/kinematics/src/internal/way-playing/coverWay.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

For timed point courses, `way-playing/playWay.ts` subtracts the interval start from both the point and attitude clocks. It plays the available fraction if the interval ends before the last point. `AutoMovieKinematicsTimeSetting.test.ts` checks the position, heading and angular velocity at unequal key times on a six-legged rig with two start times and two arrival times.

`src/services/AutoMovieKinematicsTimeSetting.test.ts` calls `set` on a person, horse and excavator and checks the end of a six-legged walk with an undecided event at two time scales. `src/internal/schedule-setting/setTimes.test.ts` checks the phases returned by `set` for two carts. Before a cut at 5 s, the plan keeps both contacts at 0–10 s and 20–60 s. After the decision only 0–5 s remains. Separate cases check a cut during the approach, successive decisions, cuts at the start and end, the uncut plan and the absence of spurious findings.

- satisfied: true

# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.open

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the moments, durations and ways of the staging and the limits of the rigs. The call path has 7 declarations in 3 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: lists the moments with those that are not yet decided and those that call something off. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTimeSetting.test.ts` (1 case). Verifies `set`, `open`, and `settle` across unrelated stagings (`person`, `horse`, `excavator`, six-legged walker with unreachable events) and multiple time scales (`0.1`, `25`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsTimeSetting.ts#AutoMovieKinematicsTimeSetting.settle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the moments, durations and ways of the staging and the limits of the rigs. The call path has 3 declarations in 3 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: drops what begins at a moment without a second and lets what waits for such an end last to the end. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsTimeSetting.test.ts` (1 case). Verifies `set`, `open`, and `settle` across unrelated stagings (`person`, `horse`, `excavator`, six-legged walker with unreachable events) and multiple time scales (`0.1`, `25`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

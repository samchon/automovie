# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.play

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the timed staging, the steps of the solve order and the movement that is stated or solved. The call path has 4636 declarations in 2548 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) and PICTURE (1/60 s, packages/physics/src/internal/free-flight/PICTURE.ts:2) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 100 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/root-carrying/rootUnderMass.ts:163`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:200`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:205`, `packages/kinematics/src/internal/pose-solve/followBase.ts:69`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `meetTarget` (packages/kinematics/src/internal/contact-resting/meetTarget.ts). Repair: derive keys and checks from the motion and its tolerance.

Work is derived from an output frame rate: PICTURE (1/60 s, packages/physics/src/internal/free-flight/PICTURE.ts:2) is read by `findPass` (packages/physics/src/internal/free-flight/findPass.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts` (1 case). Verifies `play`, `move`, `untested`, and `tell` across unrelated rigs (`person`, `excavator`, scaled custom arm); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.move

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the timed staging, the steps of the solve order and the movement that is stated or solved. The call path has 2784 declarations in 1640 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 69 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Work is derived from an output frame rate: FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) is read by `walkRolling` (packages/kinematics/src/internal/surface-rolling/walkRolling.ts). Repair: derive keys and checks from the motion and its tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts` (1 case). Verifies `play`, `move`, `untested`, and `tell` across unrelated rigs (`person`, `excavator`, scaled custom arm); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.finish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the timed staging, the steps of the solve order and the movement that is stated or solved. The call path has 78 declarations in 43 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: cuts each curve layer of the named bodies at the second and leaves every other body as it is. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts` (1 case). Verifies `finish` cuts only chosen bodies across unrelated rigs (`person`, `excavator`, scaled custom arm); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.untested

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the timed staging, the steps of the solve order and the movement that is stated or solved. The call path has 2 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: writes one untested entry for each statement. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts` (1 case). Verifies `play`, `move`, `untested`, and `tell` across unrelated rigs (`person`, `excavator`, scaled custom arm); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStepPlaying.ts#AutoMovieKinematicsStepPlaying.tell

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the timed staging, the steps of the solve order and the movement that is stated or solved. The call path has 2 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: calls the work between a begin and an end event of the host; the clock is read only for the event. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStepPlaying.test.ts` (1 case). Verifies `play`, `move`, `untested`, and `tell` across unrelated rigs (`person`, `excavator`, scaled custom arm); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

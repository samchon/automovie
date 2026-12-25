# src/services/AutoMovieKinematicsMotionMeasuring.ts#AutoMovieKinematicsMotionMeasuring.trace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a measure or statement (declaration), the played motion and the interval. The call path has 1878 declarations in 1139 files of kinematics, physics and geometry.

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

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionMeasuring.test.ts` (12 cases). Since CI commit d7d2963f66, 15 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/walkPredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsMotionMeasuring.ts#AutoMovieKinematicsMotionMeasuring.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a measure or statement (declaration), the played motion and the interval. The call path has 1883 declarations in 1148 files of kinematics, physics and geometry.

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

Tests: `packages/kinematics/src/internal/motion-measuring/measureEffort.test.ts` (8 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionMeasuring.test.ts` (12 cases), `packages/kinematics/src/services/AutoMovieKinematicsStatementMeasuring.test.ts` (33 cases), `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). Since CI commit d7d2963f66, 15 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/IMeasurePredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

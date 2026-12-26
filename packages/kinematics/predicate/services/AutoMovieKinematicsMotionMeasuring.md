# src/services/AutoMovieKinematicsMotionMeasuring.ts#AutoMovieKinematicsMotionMeasuring.trace

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by a measure or statement (declaration), the played motion and the interval. The call path has 1878 declarations in 1139 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

`internal/motion-measuring/traceSource.ts` checks each fitted cubic against the quarter points and the observations inside all four quarters. It bisects a piece whose observed error exceeds the requested tolerance while the piece exceeds the time limit. The regression in `seenSeconds.test.ts` locates a peak at 125 ms that is absent at every quarter point of a one-second interval.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

The additional observations still include every drawn picture. The enclosing readers need a separate review of which observations can be shared.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The fit now uses the observations the source already produced. Repeated source evaluations at shared endpoints of child spans remain unmeasured.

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

`internal/motion-measuring/compareSpan.ts` measures the deviation of each interior reading from the chord through its neighbours, using the differences to the bounds for a question. `halveMeasure.ts` refines on excessive deviation or a mixed verdict until the time limit. Between cuts, consecutive sampled answers that agree share one report. The report keeps the refined samples, both margin ranges and the final state. Two violations must miss the same bound. `seenSeconds.test.ts` checks the peak and both sides of a jump for an accepted and a missed bound. It also distinguishes coarse and fine readings of a reversal inside 20 ms.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

This is evidence for the sampled measure. It gives no continuous bound between observations.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

The initial schedule retains drawn frames and the midpoint of each span. The accuracy and time requested for the measure determine refinement. Repeated source evaluations during subdivision remain unmeasured.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/motion-measuring/measureEffort.test.ts` (8 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionMeasuring.test.ts` (12 cases), `packages/kinematics/src/services/AutoMovieKinematicsStatementMeasuring.test.ts` (33 cases), `packages/kinematics/src/services/AutoMovieKinematicsSurfaceRolling.test.ts` (24 cases). Since CI commit d7d2963f66, 15 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/IMeasurePredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

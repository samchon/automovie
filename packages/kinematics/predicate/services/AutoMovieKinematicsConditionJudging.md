# src/services/AutoMovieKinematicsConditionJudging.ts#AutoMovieKinematicsConditionJudging.judge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the predicate (declaration), the interval and the played motion with its rigs. The call path has 1913 declarations in 1170 files of kinematics, physics and geometry.

A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk); `isOneLimb` in `packages/kinematics/src/internal/contact-placing/listTaken.ts` was renamed to `isOnOwnChain`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It samples by an output frame rate: the call path reads FRAME_STEP (1/30 s, packages/geometry/src/motion/interpolation/AutoMovieGeometryMotionSampling.ts:19) where the clause wants spacing derived from the motion and its tolerance.

The call path writes 41 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:172`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:198`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:412`, `packages/kinematics/src/internal/mass-movement/prepareBoundedSupportSolver.ts:422`, `packages/kinematics/src/internal/mass-movement/fitContactWay.ts:198`. Repair: derive each from the declared tolerance or state its origin where it is written.

Repair for the rate: derive the spacing from the curves and the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

`halveMeasure` checks departures from neighbouring chords against the requested resolution and preserves the sampled status. `sourceLoad` prepares the value once when `hasStandingLoads` establishes a single stationary phase. The public load condition tests in `AutoMovieKinematicsLoadReading.test.ts` count the same mass reads as a first-instant query and keep absent or incompatible relation references untested. Other measures and changing loads still need evidence that every observation beyond the motion-derived cuts is necessary.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/condition-judging/afterTimes.test.ts` (3 cases), `packages/kinematics/src/services/AutoMovieKinematicsConditionJudging.test.ts` (7 cases). Since CI commit d7d2963f66, 17 files of the call path, such as `packages/kinematics/src/internal/motion-measuring/walkPredicate.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

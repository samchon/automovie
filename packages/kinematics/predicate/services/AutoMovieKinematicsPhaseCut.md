# src/services/AutoMovieKinematicsPhaseCut.ts#AutoMovieKinematicsPhaseCut.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the moments and intervals of the statements and the tolerance of time. The call path has 82 declarations in 59 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: sorts the moments, joins those within the tolerance of time (IHMC, cited) and cuts the time there; its constants are stated shares of that tolerance and of a sum of 1. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsBaseLaying.test.ts` (24 cases), `packages/kinematics/src/services/AutoMovieKinematicsContactPlacing.test.ts` (15 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionAddition.test.ts` (28 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionWriting.test.ts` (25 cases) and 2 more files. Since CI commit d7d2963f66, its test file changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

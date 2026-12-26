# src/services/AutoMovieKinematicsStatementReads.ts#AutoMovieKinematicsStatementReads.find

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the frames and coordinates that the statements name and the joint trees of the rigs. The call path has 92 declarations in 44 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: walks the joint tree from each named frame or coordinate to the root and lists what reads each. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/internal/stated-ties/statedTies.test.ts` (4 cases), `packages/kinematics/src/services/AutoMovieKinematicsBaseChecking.test.ts` (49 cases), `packages/kinematics/src/services/AutoMovieKinematicsClipFitting.test.ts` (31 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionDemand.test.ts` (9 cases) and 6 more files. Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

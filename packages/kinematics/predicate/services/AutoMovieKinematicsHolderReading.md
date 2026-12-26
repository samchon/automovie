# src/services/AutoMovieKinematicsHolderReading.ts#AutoMovieKinematicsHolderReading.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the relations of each phase with their stated leads (declaration) and their schedule. The call path has 30 declarations in 25 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: takes the stated lead, else the fixed body, else the one with its own path, else the one nearer to what bears both, else the world. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsHolderReading.test.ts` (10 cases). Since CI commit d7d2963f66, 2 files of the call path, such as `packages/kinematics/src/internal/solve-order/wholeLeaders.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

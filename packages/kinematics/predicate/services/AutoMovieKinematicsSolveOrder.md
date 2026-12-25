# src/services/AutoMovieKinematicsSolveOrder.ts#AutoMovieKinematicsSolveOrder.order

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by what each active statement reads and who leads whom (declaration). The call path has 122 declarations in 72 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: statements that need each other form one part, labelled by its least number; then the least part whose needs are placed comes next. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsClipFitting.test.ts` (31 cases), `packages/kinematics/src/services/AutoMovieKinematicsPoseSolve.test.ts` (43 cases), `packages/kinematics/src/services/AutoMovieKinematicsSolveOrder.test.ts` (17 cases). Since CI commit d7d2963f66, 3 files of the call path, such as `packages/kinematics/src/internal/solve-order/settleLeaders.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

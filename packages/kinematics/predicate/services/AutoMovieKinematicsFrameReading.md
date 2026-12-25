# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.delay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the resolved frames (declaration) and the placed links of the bodies (motion). The call path has 4 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: reads a delayed frame at the asked second less its delay, and never before the last of its bodies began. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsFrameReading.ts#AutoMovieKinematicsFrameReading.place

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the resolved frames (declaration) and the placed links of the bodies (motion). The call path has 506 declarations in 274 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The frame rules (beside, between, turned, aimed, laid onto a surface) compute geometric results, and not every one of them cites a method at its code. Repair: add @reference at each frame rule.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsFrameReading.test.ts` (1 cases), `packages/kinematics/src/services/AutoMovieKinematicsSurfacePreparing.test.ts` (2 cases). Its one case places one frame between two sites; the other frame kinds are not tested through this function, and no case changes scale or orientation. Repair: add them.

- satisfied: false

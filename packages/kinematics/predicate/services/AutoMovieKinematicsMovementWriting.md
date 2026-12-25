# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.write

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, its loose runs and the starts and rigs of the staging. The call path has 1389 declarations in 777 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 1 literal tolerance or limit line with no comment that states origin, unit or scale, such as `packages/physics/src/internal/loose-simulation/readDampingRatio.ts:37`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

A loose part that nobody has run is written rigid through stiffLoose (packages/kinematics/src/internal/loose-running/stiffLoose.ts) without a finding. Repair: report each stiffened part.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. It is reached only through tests of other packages, such as `packages/compiler/src/internal/staging-compilation/playLegs.test.ts`; packages/compiler staging still had open failures on CI at d7d2963f66, so no passing run proves it. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.stand

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, its loose runs and the starts and rigs of the staging. The call path has 90 declarations in 40 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

It places the start frames through the injected placeFrames pass, whose frame rules do not all cite a method. Repair: add @reference at each frame rule.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsMovementWriting.ts#AutoMovieKinematicsMovementWriting.measureStruts

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the finished movement, its loose runs and the starts and rigs of the staging. The call path has 1396 declarations in 783 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 1 literal tolerance or limit line with no comment that states origin, unit or scale, such as `packages/physics/src/internal/loose-simulation/readDampingRatio.ts:37`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

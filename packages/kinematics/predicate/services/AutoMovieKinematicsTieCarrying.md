# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.carry

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the ties of a rig, the values of its coordinates and the tolerance. The call path has 124 declarations in 49 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The tooth and slack memory of the ties computes a result without a cited method. Repair: add @reference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.valuesAt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the ties of a rig, the values of its coordinates and the tolerance. The call path has 8 declarations in 8 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: evaluates the cubic of each coordinate at the second from the asked side, or takes its still value. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. It is reached only through tests of other packages, such as `packages/compiler/src/internal/staging-compilation/nextTies.test.ts`; packages/compiler staging still had open failures on CI at d7d2963f66, so no passing run proves it. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

# src/services/AutoMovieKinematicsTieCarrying.ts#AutoMovieKinematicsTieCarrying.missesOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the ties of a rig, the values of its coordinates and the tolerance. The call path has 11 declarations in 8 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Angles take the fixed 0.001 rad allowance of coordinateAllowance.ts:10 instead of the declared angle tolerance. Repair: derive it from the declared tolerance.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

No kinematics test calls this function. No test calls it, in kinematics or elsewhere. Repair: test it through this service on unrelated rigs, sizes and orientations.

- satisfied: false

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

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts` (1 case). Verifies `write` (both named and draft) across unrelated rigs (`person`, `excavator`, scaled/rotated custom tie rigs at `0.1` and `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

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

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts` (1 case). Verifies `stand` and `measureStruts` across unrelated rigs (`person`, `excavator`, and rotated overstretched tie rigs at scales `0.1` and `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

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

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementWriting.test.ts` (1 case). Verifies `stand` and `measureStruts` across unrelated rigs (`person`, `excavator`, and rotated overstretched tie rigs at scales `0.1` and `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

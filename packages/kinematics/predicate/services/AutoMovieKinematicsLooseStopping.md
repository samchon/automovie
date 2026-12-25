# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stop

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the runs of loose matter and their requests (declaration and rig) and the second. The call path has 1515 declarations in 830 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Resolves loose-matter stopping states through the physics linear-dashpot and loose-simulation solver. Every internal numerical tolerance and limit in the call path states its origin, unit, and scale (`packages/physics/src/internal/loose-simulation/readDampingRatio.ts` `CRITICAL_BAND = 1e-12` documented in `f1ffbf62bd`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLooseStopping.test.ts` (1 case). Verifies `stop`, `stiffen`, and `moverOf` on `CLOTHED_RIG` (sheet cloth + cord rope + whole body) across time spans (`0.5`, `4`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.stiffen

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the runs of loose matter and their requests (declaration and rig) and the second. The call path has 3 declarations in 3 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: writes for each loose part that is no joint chain one state: its rest shape at rest on the root of its body. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

A cloth or cord that should move by itself is kept rigid in its rest shape (packages/kinematics/src/internal/loose-running/stiffLoose.ts) and no finding says so. Repair: report each stiffened part.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLooseStopping.test.ts` (1 case). Verifies `stop`, `stiffen`, and `moverOf` on `CLOTHED_RIG` (sheet cloth + cord rope + whole body) across time spans (`0.5`, `4`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsLooseStopping.ts#AutoMovieKinematicsLooseStopping.moverOf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the runs of loose matter and their requests (declaration and rig) and the second. The call path has 42 declarations in 22 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: chooses simulation, lag or pose from what the author asks and states of the part. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsLooseStopping.test.ts` (1 case). Verifies `stop`, `stiffen`, and `moverOf` on `CLOTHED_RIG` (sheet cloth + cord rope + whole body) across time spans (`0.5`, `4`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

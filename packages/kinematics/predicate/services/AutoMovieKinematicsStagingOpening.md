# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration with its rigs and the state that it goes on from. The call path has 103 declarations in 68 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Delegates through `admitRig` (`RigAdmission.admit`, citing Drake, O. K. Smith, Norton 2020 in `a89d772a9c`, and Todhunter 1886 / Grassia 1998 in `1f2c8bae39`) and `readStaging` (`StagingReading.read`, whose dimensionless `PART = 0.01` derived-unit fallback in `assumeError.ts` is documented and paired with a `missing` warning in `2c5dbc15ba`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/staging-opening/readDeclaration.ts:31-101`): prunes only unreferenced pure-follower links via `AutoMovieKinematicsRigAdmission.named`, isolates missing or failing rigs per body (`rigs[body.id] = null`) while reading all remaining bodies, tags every rig/staging/read finding with declaration segments and causes, and drops no fault silently. Covered by `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts` (1 case). Verifies `read` across unrelated rigs (`person`, `horse`, `excavator`, and continuing scaled/rotated custom follower rigs); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.adopt

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration with its rigs and the state that it goes on from. The call path has 89 declarations in 58 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: renumbers the links of an earlier state into the rig that goes on, by link id. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts` (1 case). Verifies `adopt`, `goOn`, `start`, `declareRigs`, and `silence` across unrelated rigs (`person`, `horse`, `excavator`, and pruned/full follower rigs at scales `0.1` and `10` with non-identity rotations); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.goOn

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration with its rigs and the state that it goes on from. The call path has 3 declarations in 3 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: lists the bodies whose id and rig also stand in the state. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts` (1 case). Verifies `adopt`, `goOn`, `start`, `declareRigs`, and `silence` across unrelated rigs (`person`, `horse`, `excavator`, and pruned/full follower rigs at scales `0.1` and `10` with non-identity rotations); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.start

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration with its rigs and the state that it goes on from. The call path has 7 declarations in 6 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: copies the place and coordinates of a state body into a start in the world, or null where it does not exist. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts` (1 case). Verifies `adopt`, `goOn`, `start`, `declareRigs`, and `silence` across unrelated rigs (`person`, `horse`, `excavator`, and pruned/full follower rigs at scales `0.1` and `10` with non-identity rotations); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.declareRigs

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration with its rigs and the state that it goes on from. The call path has 36 declarations in 20 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: puts the declared rigs back into the resolved staging by body. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts` (1 case). Verifies `adopt`, `goOn`, `start`, `declareRigs`, and `silence` across unrelated rigs (`person`, `horse`, `excavator`, and pruned/full follower rigs at scales `0.1` and `10` with non-identity rotations); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsStagingOpening.ts#AutoMovieKinematicsStagingOpening.silence

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the declaration with its rigs and the state that it goes on from. The call path has 110 declarations in 74 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: drops the silenced statements and reads again what the remaining ones depend on. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStagingOpening.test.ts` (1 case). Verifies `adopt`, `goOn`, `start`, `declareRigs`, and `silence` across unrelated rigs (`person`, `horse`, `excavator`, and pruned/full follower rigs at scales `0.1` and `10` with non-identity rotations); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

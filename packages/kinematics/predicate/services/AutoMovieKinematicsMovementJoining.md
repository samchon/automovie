# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cutCurve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by curves and entries of a movement and the seconds at which they are cut or joined. The call path has 13 declarations in 13 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: keeps the pieces between two seconds and re-expands the first cubic about the cut. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts` (1 case). Verifies `cutCurve`, `follow`, `layRuns`, and `isSameFrame` across multiple value and time scales (`(1e-2, 0.1)` and `(1e2, 10)`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.cut

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by curves and entries of a movement and the seconds at which they are cut or joined. The call path has 19 declarations in 17 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: cuts every curve of an entry at the same two seconds. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts` (1 case). Verifies `cut` across multiple value and time scales (`(1e-2, 0.1)` and `(1e2, 10)`) preserving exact cubic values; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.follow

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by curves and entries of a movement and the seconds at which they are cut or joined. The call path has 19 declarations in 17 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: concatenates two entries of one body and holder, writing what only one of them moves as its stated number. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts` (1 case). Verifies `cutCurve`, `follow`, `layRuns`, and `isSameFrame` across multiple value and time scales (`(1e-2, 0.1)` and `(1e2, 10)`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.layRuns

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by curves and entries of a movement and the seconds at which they are cut or joined. The call path has 32 declarations in 24 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: puts the coordinates of each run over its seconds in place of the played ones and keeps every other curve. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts` (1 case). Verifies `cutCurve`, `follow`, `layRuns`, and `isSameFrame` across multiple value and time scales (`(1e-2, 0.1)` and `(1e2, 10)`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMovementJoining.ts#AutoMovieKinematicsMovementJoining.isSameFrame

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by curves and entries of a movement and the seconds at which they are cut or joined. The call path has 3 declarations in 2 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: compares two frames field by field: the rule and the bodies that it reads. The call path was scanned for literal tolerances and limits; none with a meter margin or without a stated origin decides the result.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. The function is stateless wiring or a direct rule over its inputs: it keeps nothing between calls, and it drops or clamps no declared part without saying so.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMovementJoining.test.ts` (1 case). Verifies `cutCurve`, `follow`, `layRuns`, and `isSameFrame` across multiple value and time scales (`(1e-2, 0.1)` and `(1e2, 10)`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

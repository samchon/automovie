# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.add

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the laws, their targets and seeds (declaration), the rigs and the finished movement. The call path has 862 declarations in 449 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 46 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:618`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:656`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:845`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:846`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:933`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionAddition.test.ts` (28 cases). Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.tolerate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the laws, their targets and seeds (declaration), the rigs and the finished movement. The call path has 866 declarations in 451 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 46 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:618`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:656`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:845`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:846`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:933`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionAdditionTolerate.test.ts` (1 case). Verifies `tolerate` returns empty for unfollowed additions and scale-invariant factor tolerance inversely proportional to addition amplitude across scales (`0.1`, `10`); verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.raise

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the laws, their targets and seeds (declaration), the rigs and the finished movement. The call path has 1509 declarations in 843 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 29 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/pose-solve/warmPose.ts:200`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:205`, `packages/kinematics/src/internal/pose-solve/followBase.ts:69`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:298`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:304`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Not proven: that only unaffected work is pruned, that each declaration fault costs its statement alone and that every dropped or unresolved part becomes a finding was not established for this call path, by reading or by a test that CI ran on this source. Repair: show each with the file and test.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsMotionAddition.raise.test.ts` (5 cases). Since CI commit d7d2963f66, 9 files of the call path, such as `packages/kinematics/src/internal/motion-addition/raiseFrames.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsMotionAddition.ts#AutoMovieKinematicsMotionAddition.IRaisedPart.moved

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the wanted frame curves of the additions, the second and the side. A scan of the identifiers in the call path for action, body-part and object words found none beyond mechanism and geometry terms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The method and rule: for each frame the first addition whose interval holds the second gives the entry, and its place and attitude curves are evaluated at that second (`frame-adding/movedAt.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path. It keeps nothing; a frame has no entry only where no addition moves it at that second.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

It is reached only through `MotionAddition.raise`, whose call path changed since CI commit d7d2963f66 (compared to 89e1166bbc), and no finished CI run has reported on this source. Repair: run unit (engine) on the head and judge again.

- satisfied: false

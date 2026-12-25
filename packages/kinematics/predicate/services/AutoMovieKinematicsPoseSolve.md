# src/services/AutoMovieKinematicsPoseSolve.ts#AutoMovieKinematicsPoseSolve.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the statements and their ranks (declaration), the rigs, the near pose and the second. The call path has 1453 declarations in 818 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 29 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/pose-solve/warmPose.ts:200`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:205`, `packages/kinematics/src/internal/pose-solve/followBase.ts:69`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:298`, `packages/kinematics/src/internal/pose-solve/warmPose.ts:304`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/pose-solve/solvePose.ts:18-62`): solves only the active part's unknowns at one moment (no output-frame-rate sampling), skips load extraction only when wishes are missed (still computing exact box-bound flags), re-measures every statement on the returned pose, reports round exhaustion via `stopped: "settled" | "rounds"`, and returns all `[...problem.findings, ...state.findings]` via `answerWith`. Covered by `AutoMovieKinematicsPoseSolve.test.ts` (43 cases) and `AutoMovieKinematicsClipFitting.test.ts` (31 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsClipFitting.test.ts` (31 cases), `packages/kinematics/src/services/AutoMovieKinematicsPoseSolve.test.ts` (43 cases). Since CI commit d7d2963f66, 8 files of the call path, such as `packages/kinematics/src/internal/pose-solve/solvePose.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

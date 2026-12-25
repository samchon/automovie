# src/services/AutoMovieKinematicsBaseLaying.ts#AutoMovieKinematicsBaseLaying.lay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the bases and keys of the staging (declaration), the rigs and the seconds of its moments. The call path has 1533 declarations in 868 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 46 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:618`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:656`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:845`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:846`, `packages/geometry/src/internal/quadratic-program/prepareKktFactor.ts:933`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/least-work/layBases.ts:19-61`): lays bodies once in deterministic topological dependency order from declared keys and tolerances (no output-frame-rate sampling), breaks cyclic root-frame dependencies with an explicit `conflict` finding, accumulates all per-body and per-key faults into `answerWith` while laying remaining bases intact, and prunes no affected work. Covered by `packages/kinematics/src/services/AutoMovieKinematicsBaseChecking.test.ts` (49 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsBaseChecking.test.ts` (49 cases), `packages/kinematics/src/services/AutoMovieKinematicsBaseLaying.test.ts` (24 cases), `packages/kinematics/src/services/AutoMovieKinematicsMotionFolding.test.ts` (7 cases), `packages/kinematics/src/services/AutoMovieKinematicsStagingReporting.test.ts` (10 cases) and 1 more files. Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

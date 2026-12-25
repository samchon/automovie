# src/services/AutoMovieKinematicsStatementResolving.ts#AutoMovieKinematicsStatementResolving.resolve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by one stated statement, the resolved staging and its rigs. The call path has 559 declarations in 294 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Where a value states no error it takes 1 percent of the greatest stated value, which the source itself calls an assumption and no measurement (packages/kinematics/src/internal/staging-reading/assumeError.ts:13), so it has no method or measured origin. Repair: require the error from the author or cite its source.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/staging-reading/resolveStatement.ts:24-95`): stateless single-statement pass without mutating the staging or sampling by frame rate; `readMended` isolates faults within the statement, rejects unsupported compound types (`group`/`cycle`/`choice`/`instant`) with an explicit `unsupported` finding, and reports all dropped or unresolved fields via `answerReading`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsStatementResolving.test.ts` (34 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsStatementResolving.test.ts` (3 cases). Since CI commit d7d2963f66, 1 files of the call path, such as `packages/kinematics/src/internal/staging-reading/PREDICATE_FIELDS.ts` changed (compared to 89e1166bbc), and no finished CI run has reported on this source, so the promise is unverified. Repair: run unit (engine) on the head and judge again.

- satisfied: false

# src/services/AutoMovieKinematicsRankedProgram.ts#AutoMovieKinematicsRankedProgram.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the rows, bounds, weights and ranks that the caller states. The call path has 43 declarations in 22 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call path writes 6 literal tolerance or limit lines with no comment that states origin, unit or scale, such as `packages/kinematics/src/internal/ranked-program/loadStructuredRanks.ts:295`, `packages/kinematics/src/internal/ranked-program/solveStructuredRanks.ts:620`, `packages/kinematics/src/internal/ranked-program/solveStructuredRanks.ts:621`, `packages/geometry/src/internal/dense-linear-algebra/prepareIncrementalLdl.ts:305`, `packages/geometry/src/internal/dense-linear-algebra/prepareIncrementalLdl.ts:306`. Repair: derive each from the declared tolerance or state its origin where it is written.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/ranked-program/checkRanks.ts`, `partitionRankComponents.ts`, `solveRanks.ts`, `solveStructuredRanks.ts`): stateless per call with no frame-rate coupling; partitions only mathematically decoupled variable connected components (`partitionRankComponents.ts`), validates every size/rank/weight fault in `checkRanks.ts` with explicit findings, and reports unsatisfied rows and round exhaustion via `missed`, `pressures`, and `stopped: "settled" | "rounds"`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsRankedProgram.test.ts` (11 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsRankedProgram.test.ts` (11 cases). Solves the same multi-rank constrained program across row and unit scales (`1e-3`, `1`, `1e3`, `1e5`) in addition to active-set warm starts and invalid-input refusals; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

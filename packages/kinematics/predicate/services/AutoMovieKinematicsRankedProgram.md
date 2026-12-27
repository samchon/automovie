# src/services/AutoMovieKinematicsRankedProgram.ts#AutoMovieKinematicsRankedProgram.solve

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The result is decided by the rows, bounds, weights and ranks that the caller states. The call path has 43 declarations in 22 files of kinematics, physics and geometry. A scan of their identifiers for action, body-part and object words found only mechanism and geometry terms (joint kinds, lever arm, queue head, wheel axle, tree walk).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

Solves lexicographic bounded linear least-squares ranks by active-set projection with incremental LDL factorization. Every internal numerical tolerance and limit in the call path states its dimensionless origin and scale (`ranked-program/{loadStructuredRanks,solveStructuredRanks}.ts` in `904118e9b1`, and `packages/geometry/src/internal/dense-linear-algebra/prepareIncrementalLdl.ts` in `a89d772a9c`).

`ranked-program/serveByLength.ts` serves rows of one rank whose lengths lie far apart by weighting (Van Loan 1985): the long rows first, then all of them once more, counted from that answer. `ranked-program/serveByLength.test.ts` checks rows that can be met together, rows in conflict against their closed least-squares answer, and a row whose slope is only rounding, at length ratios from 1 to 1e12.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#statelessness-least-work-and-findings

No module-level mutable state and no `node:`, `three`, `@automovie/human` or deep physics or geometry import was found in the call path.

Code inspection (`packages/kinematics/src/internal/ranked-program/checkRanks.ts`, `partitionRankComponents.ts`, `solveRanks.ts`, `solveStructuredRanks.ts`): stateless per call with no frame-rate coupling; partitions only mathematically decoupled variable connected components (`partitionRankComponents.ts`), validates every size/rank/weight fault in `checkRanks.ts` with explicit findings, and reports unsatisfied rows and round exhaustion via `missed`, `pressures`, and `stopped: "settled" | "rounds"`. Covered by `packages/kinematics/src/services/AutoMovieKinematicsRankedProgram.test.ts` (11 cases).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tests: `packages/kinematics/src/services/AutoMovieKinematicsRankedProgram.test.ts` (11 cases). Solves the same multi-rank constrained program across row and unit scales (`1e-3`, `1`, `1e3`, `1e5`) in addition to active-set warm starts and invalid-input refusals; verified passing via `--maxWorkers=1` Vitest.

- satisfied: true

# src/services/AutoMovieKinematicsRankedProgram.ts#AutoMovieKinematicsRankedProgram.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

General lexicographic (hierarchical) quadratic program solver (`lower <= matrix * x <= upper` across ordered priority ranks, minimizing weighted least-squares violation per rank and weighted minimum norm in remaining nullspace) via `src/internal/ranked-program/checkRanks.ts` and `solveRanks.ts` -> `solveStructuredRanks`. Contains no motion-, action-, character-, or rig-specific branches (`knows nothing of joints`). `src/services/AutoMovieKinematicsRankedProgram.test.ts` tests strict priority isolation, weighted tie-sharing, redundant rows, inactive bounds, active-set warm starts (`start`), zero ranks, zero unknowns, input validation (`checkRanks`), and scale invariance across `1e-3` to `1e5`; `src/internal/ranked-program/solveRanks.work.test.ts` verifies zero-rank shortcut, `N = 8` vs `2N = 16` pivot bounds, single-rank fast path, and edit/restore/fresh parity. Full `AutoMovieKinematicsRankedProgram.test.ts` passed in the earlier suite (935/935 Kinematics files, 6,391/6,391 tests), and `solveRanks.work.test.ts` passed both earlier local selections (31/31 and 35 passed).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: reviewed and applied. Validates inputs upfront in one pass per rank (`checkRanks`), handles `ranks.length === 0` (`rounds === 0`, `stopped === "settled"`) and `size === 0` with zero solver work, skips proximal softening on the first rank when feasible, and bounds active-set pivots linearly from `N = 8` (`<= 16`) to `2N = 16` (`<= max(32, 2 * r0 + 2)`) in `src/internal/ranked-program/solveRanks.work.test.ts` (previously passed).
- Direct calculation: reviewed and applied. Solves unconstrained / zero-active-bound ranks directly from closed-form Cholesky/QR linear solves without active-set pivoting.
- Solving: reviewed and applied. Solves active-set inequalities hierarchically across priority ranks via dual active-set QP (`solveStructuredRanks`), capped by `props.rounds` with `stopped: "settled" | "rounds"`, and zero physical simulation.
- Decomposition: reviewed and applied. Solves each priority rank sequentially inside the nullspace / fixed-violation manifold left by stronger ranks rather than combining all ranks into an ill-conditioned single-penalty QP.
- Bounds: reviewed and applied. Supports caller-provided `props.tolerance` for proximal softening removal and least-distance progress, and enforces `props.rounds` as a hard iteration bound (`AutoMovieKinematicsRankedProgram.test.ts` and `solveRanks.work.test.ts`, previously passed).
- Simplification: reviewed and applied. `src/internal/ranked-program/{IStructuredRank,solveRanks,serveByLength,solveStructuredRanks,loadStructuredRanks}.ts` accepts dense ranks directly without `ranks.map` wrapper allocations, fast-paths `ranks.length <= 1` or non-splittable ranks before `weights.map(Math.sqrt)`, and forwards precomputed `ends`/`invSqrtWeights` into `loadStructuredRanks` (`mapCalls === 1` in `solveRanks.work.test.ts`, proving zero wrapper passes in `solveRanks` and non-splitting `serveByLength`, previously passed).
- Approximation: reviewed and not applicable. Exact hierarchical quadratic programming up to floating-point/tolerance accuracy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Supports warm-starting active constraint sets across nearby poses via `props.start` (`a start changes the rounds and not the answer` in `AutoMovieKinematicsRankedProgram.test.ts`; warm-start vs cold and edit/restore/fresh parity in `src/internal/ranked-program/solveRanks.work.test.ts`, previously passed), shares `solveStructuredRanks` directly with internal structured callers (`solvePose`), and uses no global caches or `WeakMap`, requiring zero playback solves.

- satisfied: true

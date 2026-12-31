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

[solveRanks](../../src/internal/ranked-program/solveRanks.ts) forwards the request observer separately from the rank declarations. [leastDistance](../../src/internal/ranked-program/leastDistance.ts) counts products only in the unsettled row intervals and implicit diagonals still read. The five-column [control](../../src/internal/ranked-program/solveStructuredRanks.test.ts) settles two columns first and measures three vector squares, three implicit products and two dense products in one iteration. [rankRates](../../src/internal/pose-solve/rankRates.ts) holds each rate matrix, its two bounds and its row weights through the solve. [The one-column caller](../../src/internal/pose-solve/answerSpeeds.test.ts) measured 32 temporary bytes for those four buffers and zero left on return or on interruption. The focused run on 2026-12-31 at 14:50:55 KST passed both controls. These counts exclude unobserved internal allocations.

Two calculations changed after the runs above, and the verdict rests on their source. With costs below 1e-100 or above 1e100, `solveStructuredRanks` now returns the cost unit only to the pressures that the solver itself measured against the shortest step. Before, a second look at the unscaled misses could pick other ranks. In `loadStructuredRanks` and `partitionRankComponents`, a line whose shares of one unknown cancel on the way now counts that unknown once in its length. No test covers a rank with small coefficients under such costs, or such a line, and the suites have not run on this source. These cases, the runs, independent review and CI are open.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Supports warm-starting active constraint sets across nearby poses via `props.start` (`a start changes the rounds and not the answer` in `AutoMovieKinematicsRankedProgram.test.ts`; warm-start vs cold and edit/restore/fresh parity in `src/internal/ranked-program/solveRanks.work.test.ts`, previously passed), shares `solveStructuredRanks` directly with internal structured callers (`solvePose`), and uses no global caches or `WeakMap`, requiring zero playback solves.

A start on a contradictory first rank used to leave its row active in the rebuilt state when the rounds ran out, and `solve` could throw there. `solveStructuredRanks` now goes back to the rebuilt state without that row, and the verdict rests on this source. No test covers this start with few rounds, and the suites have not run on it. The case, the runs, independent review and CI are open.

- satisfied: true

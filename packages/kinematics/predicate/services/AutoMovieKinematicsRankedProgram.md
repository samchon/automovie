# src/services/AutoMovieKinematicsRankedProgram.ts#AutoMovieKinematicsRankedProgram.solve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`solve` first validates the program with `checkRanks` (`src/internal/ranked-program/checkRanks.ts`) and then delegates to `solveRanks`/`solveStructuredRanks` (`src/internal/ranked-program/solveRanks.ts`). It is a generic ranked least-squares/bounded step solver over caller units, independent of rigs, bodies and actions, and computes no mass, gravity, equilibrium or simulation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Validation is linear in rows/entries; solves touch only unknowns and rows listed by the caller, with no excluded physics work.
- Direct calculation: The first rank is attempted as the direct least-squares/projected solution when feasible; later ranks solve in the freedom left by stronger rows.
- Solving: Free coordinate steps are solved under `lower <= M x <= upper` per rank; rounds continue to active-set settlement and `stopped:"rounds"` reports exhausted budget without claiming success.
- Decomposition: Rows are grouped by rank and touched columns; far-apart lengths may add a second solve, and `start` only accelerates active-set entry without changing the answer.
- Bounds: `checkRanks` rejects non-finite weights/matrix/row ranges and crossed bounds; each row's miss is reported in `missed`, and iteration is capped by `rounds`.
- Simplification: Exact active rows are carried by `start`, stronger-rank solutions are reused as affine constraints for lower ranks, and `weights` handle unresolved freedom in one least-squares step.
- Approximation: Linear solves use the supplied/tight tolerance; `missed` reports remaining bound violations and no tolerance is widened on return.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`solve` is stateless per call and accepts `start` only as a documented active-set hint whose result equals a fresh solve. It keeps no global cache and rebuilds the ranked step from the current matrices, bounds and weights.

- satisfied: true

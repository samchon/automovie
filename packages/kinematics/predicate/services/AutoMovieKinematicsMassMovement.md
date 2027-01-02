# src/services/AutoMovieKinematicsMassMovement.ts#AutoMovieKinematicsMassMovement.move

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`move` delegates to `moveCommonMasses` (`src/internal/mass-movement/moveCommonMasses.ts`), which explicitly rejects excluded gravity, mass, and contact-equilibrium dynamics simulation with an `uncalculated` finding via `tellMass` and returns empty mass records (`masses: []`) for every group. It performs zero gravity, mass, friction, impulse, pressure-node, or equilibrium calculations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Allocates only empty placeholder results per group (`O(G)`) and performs zero mass, gravity, volume, equilibrium, or dynamics simulation work.
- Direct calculation: Returns `{ success: false, value: { groups: ... }, errors: [tellMass(...)] }` directly.
- Solving: Zero solves, zero dynamics simulation starts, zero physics fallbacks, and zero weighing.
- Decomposition: Maps each group to an empty `{ masses: [], missed, held }` entry independently.
- Bounds: Explicit `uncalculated` finding with no tolerance relaxation.
- Simplification: Short-circuits immediately before any course, support-polygon, or contact-wrench setup.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`move` is completely stateless per call, retains no cache or observer reference, and returns deterministic refusal results.

- satisfied: true

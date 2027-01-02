# src/services/AutoMovieKinematicsMassSupport.ts#AutoMovieKinematicsMassSupport.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measure` delegates to `measureMassSupport` (`src/internal/mass-movement/measureMassSupport.ts`), which explicitly rejects excluded static support equilibrium and contact-wrench solving with an `uncalculated` finding via `refuseMass` (and likewise on `measureMassSupport.edges`). It performs zero gravity, mass, centre-of-mass, friction-cone, or equilibrium calculations.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Demand: Performs O(1) refusal with zero mass, gravity, volume, inertia, friction-cone, or equilibrium work.
- Direct calculation: Returns `refuseMass(SERVICE, "uncalculated", ...)` directly.
- Solving: Zero solves, zero dynamics simulation starts, zero physics fallbacks, and zero weighing.
- Decomposition: Single O(1) refusal with no contact or support-polygon iteration.
- Bounds: Explicit `uncalculated` finding without relaxing tolerances.
- Simplification: Eliminates `readContactWrench`, `measureFlatSupport`, `measureSupportRegion`, `measureBoundedSupport`, and `measureContactLoads` from the call path.
- Approximation: No approximation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`measure` is completely stateless per call, retains no cache, and returns deterministic refusal results.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPortHamiltonian.ts#AutoMovieGeometryPortHamiltonian.rate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rate` delegates to `src/internal/port-hamiltonian/portRate.ts#portRate`, evaluating `(J - R) grad H + U` in state order from supplied gradient, interconnection, dissipation and input arrays. It covers every admitted finite state dimension and computes no geometric shape or mass.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the state derivative vector or ordered findings are produced.
- Shape construction: No shape is constructed; the supplied square matrices are multiplied against the gradient.
- Spatial queries: No spatial query is performed.
- Coupling: Interconnection, dissipation and input terms are summed in one kernel so the energy-rate identity holds for the returned derivative.
- Numerical decisions: Arithmetic is binary64 with finite input preconditions; the first overflow is reported as a finding rather than producing nonfinite state.
- Approximation: No approximation is used; the linear form is evaluated directly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call evaluates from its supplied arrays and keeps no cache or prepared factor table.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPortHamiltonian.ts#AutoMovieGeometryPortHamiltonian.canonical

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`canonical` delegates to `src/internal/port-hamiltonian/canonicalRate.ts#canonicalRate`, evaluating one canonical coordinate and conjugate momentum with upper J entry 1, damping and force applied only to momentum. It serves the canonical port-Hamiltonian case for every admitted scalar input and computes no geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the coordinate and momentum derivatives or findings are returned.
- Shape construction: No shape is constructed.
- Spatial queries: No spatial query is performed.
- Coupling: The canonical J and damping laws are held in one kernel so coordinate and momentum derivatives remain consistent.
- Numerical decisions: Inputs are finite binary64; overflow is reported in input order and as the first overflow result.
- Approximation: No approximation is used; the two-component derivative is closed form.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation is a direct per-call evaluation with no retained state or hidden cache.

- satisfied: true

# src/space/AutoMovieGeometryRest.ts#AutoMovieGeometryRest.settle

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`settle` delegates to `src/internal/solid-rest/settleSolids.ts#settleSolids`, computing the final attitude in which a rigid thing's shared hull lies on level ground with its center of mass above what it touches, from an optional starting rotation. It treats every admitted solid set as one case and reports tied sides as warnings; center of mass is supplied by the caller and no mass, volume or inertia integral is computed here.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Only the final resting pose and contact outline corners are produced.
- Shape construction: The shared convex support of all supplied solids is derived and projected onto ground supports; hollows between solids are not counted.
- Spatial queries: Support-to-support tipping walks compute the support hull at each attitude and choose the next contact when the center of mass is outside support.
- Coupling: Supplied center of mass and solids support are coupled in the tipping rule so the final face is chosen by the projected center of mass.
- Numerical decisions: Support and tipping tests use binary64 geometric predicates; a starting equilibrium with tied fall direction emits a warning rather than choosing silently.
- Approximation: The result is the first stable attitude of the polyhedral support model; no fall dynamics or time evolution is approximated.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The computation is per call from the supplied solids and center of mass, with no retained cache, no mutation and no hidden global state.

- satisfied: true

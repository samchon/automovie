# src/geometry/surface/AutoMovieGeometrySubdivisionCage.ts#AutoMovieGeometrySubdivisionCage.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluate` forwards cage input to `src/internal/subdivision-cage/evaluateSubdivisionCage.ts#evaluateSubdivisionCage`, fitting optional limit-surface targets and performing Catmull-Clark subdivision to return a triangle mesh with diagnostics and counts. It owns shared subdivision-cage evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests one subdivided triangle mesh and extraordinary-vertex/shrinkage diagnostics; levels control subdivision passes and work scales with cage/level counts.
- Shape construction: Control cages are subdivided by Catmull-Clark rules; edges not joining exactly two faces are creases, only named vertices are pinned (pinned-pinned edges still smooth), and optional targets fit the limit surface before subdivision.
- Spatial queries: Inapplicable; cage-topology subdivision rather than spatial querying.
- Coupling: Cage topology, owners/charts/physical IDs, pinned vertices and targets are coupled in evaluation and validation; malformed/empty/negative/fractional levels throw `RangeError`.
- Numerical decisions: Binary64 subdivision/fitting arithmetic in `evaluateSubdivisionCage.ts`; out-of-range positions throw.
- Approximation: Subdivision/fitting is the Catmull-Clark limit approximation with extraordinary-vertex and shrinkage diagnostics reported; no hidden smoothing beyond cage rules.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; mesh/output diagnostics are fresh and no global cache is retained.
- satisfied: true

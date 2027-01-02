# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.zipper

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`zipper` forwards the index array, lower/upper ring vertex lists and phase arrays to `src/internal/loft/engineLoftTopology.ts#zipper`, appending triangles that stitch the rings in ascending phase order. It owns shared loft zipper connectivity in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only appended triangle indices are produced; the two-ring merge visits each ring vertex once.
- Shape construction: No positions/units/normals are built; the zipper emits indices with the stated winding and handles a one-vertex ring as a fan; existing caller indices are appended to.
- Spatial queries: Inapplicable; ordered phase merge rather than spatial search.
- Coupling: Phase normalization (`[0,2π)` with least phase start) and lower-first tie order determine the merge and winding, coupling the two rings' phase lists.
- Numerical decisions: Binary64 phase normalization/comparisons in `engineLoftTopology.ts`.
- Approximation: No approximation; topology follows exact phase order of supplied ring vertices.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; writes only into the caller-provided `indices` array, with no hidden cache.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftTopology.ts#AutoMovieGeometryLoftTopology.cap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`cap` forwards the index array, ring, apex and top flag to `src/internal/loft/engineLoftTopology.ts#cap`, appending the fan closing one ring at an apex with top/bottom winding. It owns shared cap connectivity in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only fan triangle indices are appended; one pass over ring vertices.
- Shape construction: Indices only, no positions/normals; winding flips with `top` so both caps face away from the loft as documented.
- Spatial queries: Inapplicable; sequential ring fan.
- Coupling: Ring order and `top` flag determine emitted winding.
- Numerical decisions: No numerical arithmetic; exact index selection.
- Approximation: No approximation; exact fan connectivity.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; appends into caller-owned array, no cache.
- satisfied: true

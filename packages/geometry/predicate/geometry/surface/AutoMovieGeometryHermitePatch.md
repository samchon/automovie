# src/geometry/surface/AutoMovieGeometryHermitePatch.ts#AutoMovieGeometryHermitePatch.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`evaluate` forwards a patch network input to `src/internal/hermite-patch/evaluateHermitePatchNetwork.ts#evaluateHermitePatchNetwork`, evaluating four-sided bicubic Hermite-Coons patches over shared border curves and returning a watertight triangle mesh with owner/chart/physical-id metadata and diagnostics. It owns shared Hermite patch network evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: The caller requests the evaluated patch mesh and deterministic evaluation counts; each patch is evaluated once over its boundary curves/transverse derivatives.
- Shape construction: Patches are built from shared border curves with physical vertex welding when endpoints lie within a billionth of network extent; sides must meet at corners within that distance, yielding a watertight triangle mesh.
- Spatial queries: Inapplicable; patch evaluation uses shared boundary/chart tables rather than spatial pruning.
- Coupling: Border curves, transverse derivative samples and opposite side sample counts are coupled by patch sides; unknown curves/unequal counts/nonmeeting sides/beyond-range coordinates throw.
- Numerical decisions: Binary64 Hermite-Coons evaluation with extent-relative billionth welding tolerance in `evaluateHermitePatchNetwork.ts`.
- Approximation: Exact bicubic Hermite-Coons evaluation of the supplied curves/derivatives; welding tolerance and cross-seam angle diagnostics are reported, not hidden.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; output mesh and diagnostics are freshly produced; shared border curves are evaluated/shared within the one network evaluation, no global cache.
- satisfied: true

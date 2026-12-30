# src/geometry/surface/AutoMovieGeometryHermitePatch.ts#AutoMovieGeometryHermitePatch.evaluate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryHermitePatch.evaluate](../../../src/geometry/surface/AutoMovieGeometryHermitePatch.ts), through [evaluateHermitePatchNetwork.ts](../../../src/internal/hermite-patch/evaluateHermitePatchNetwork.ts), evaluates four-sided Hermite-Coons patches using shared boundary samples, optional transverse derivatives and declared creases. It reports ownership, charts, seam angles, folds and evaluation counts.

[AutoMovieGeometryHermitePatch.test.ts](../../../src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts) covers cylinder seams, creases, collapsed patches, contact margins and scale variation. The earlier selection passed four cases.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#shared border curves with matching transverse derivatives stay watertight and G1 across cylinder patches` and `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#independent contact margins stay physically separate even when their positions coincide` and `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#reordering patches across a shared boundary preserves per-owner attribution and charts` and `src/geometry/surface/AutoMovieGeometryHermitePatch.test.ts#scales invariantly across 1e-10..1e7, distinguishes creases and folded faces, refuses invalid inputs, and converges deterministically`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: For a grid with c columns and r rows evaluate only (c minus 2) times (r minus 2) interior points instead of all c times r sites. Reverse a boundary by indexing it directly. Neither mass nor a second patch mesh is requested.
- Shape construction: The two directional Hermite blends subtract the common corner blend. Trace physical positions, area-weighted normals and the separate seam diagnostics across smooth and creased edges. [createMeshEdgeKey](../../../src/internal/mesh-topology/physicalMeshPartition/createMeshEdgeKey.ts) selects a lossless representation for physical-owner pairs and seam edges before packing. Owner pairs retain order while seam endpoints are sorted. Count two triangles per grid cell and compare with the original boundary law.
- Spatial queries: Endpoint matching uses the neighbouring 27 cells of a scale-relative hash. Compare all admitted matches and tie order with exhaustive endpoint pairs. Cell visits alone do not bound the number of coincident candidates.
- Coupling: Boundary curves constrain both incident patches. Opposite transverse directions determine smoothness. Interior samples are independent after those inputs are fixed. No iterative solve is required.
- Numerical decisions: Check the relative fold criterion, corner coincidences and reversed borders from 1e-10 through 1e7. The cosine of a nonzero angle near 1e-10 radians can round to one. [maximumNormalAngle](../../../src/internal/mesh-topology/maximumNormalAngle.ts) orders cross-length and dot pairs before evaluating at most three inverse tangents for the three seam maxima. Folded triangles that lack a normal contribute no angle. A fold-angle diagnostic does not certify exact topological orientation. Compare collapsed faces and structural refusals separately.
- Approximation: Inspect cylinder radii, cross-seam tangent gap and dihedral on the 5 by 5, 9 by 7 and 17 by 13 grids. Decreasing dihedral alone cannot bound the maximum displacement inside a cell.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Use one patch workspace and shared border identities per invocation. Compare changed and restored transverse data, patch order and crease flags against a fresh evaluation, including owner indices, physical IDs and diagnostic order.

- satisfied: false

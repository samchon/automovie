# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation measures the signed area of a closed ring of points, positive if it runs counter-clockwise. The last point joins the first. Fewer than three points give zero.

[AutoMovieGeometryPlanarArea.measure](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.ts) calls [measurePlanarArea](../../../src/internal/planar-area/measurePlanarArea.ts), which shares [sumDoubledArea](../../../src/internal/planar-area/sumDoubledArea.ts) with the other two operations. That function does the whole calculation, and the callers inside the package import it directly. Wall and floor construction use the function, for example in [evaluateWallRelease](../../../src/internal/environment-runtime/evaluateWallRelease.ts) and [measureSlabCuts](../../../src/internal/environment-runtime/measureSlabCuts.ts).

`src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts#measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings` covers both windings, translated rings and an overflowing area. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller gets one number. No centroid, face or mass is computed, and a ring below three points costs nothing.
- Shape construction: Reviewed and rejected. The sum over the edges needs no triangulation, also where the ring crosses itself.
- Spatial queries: Reviewed and rejected. Every edge contributes, so none can be skipped.
- Coupling: Reviewed and applied. All products are taken from the first point and summed in one pass of 2n products.
- Numerical decisions: Reviewed and applied. The sum of the magnitudes bounds the rounding. If the area does not exceed that bound or a product overflows, one exact sum over the original coordinates decides it.
- Approximation: Reviewed and applied. The exact sum is halved before it is rounded, so an area stays finite although its double overflows. An area beyond binary64 returns infinity without a sign.

No case has an area that fits while its double overflows. No case counts how often the exact sum runs. A ring without area always takes it, because no rounding bound can prove a zero.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept between calls. The exact sum builds one list of 2n integers for its call. Any changed point needs a new sum. The sum depends on the ring alone, so an undo gives the former bits. No case changes a point and restores it.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureDoubled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation returns twice the signed area. Callers that only compare or read the winding need no division.

[AutoMovieGeometryPlanarArea.measureDoubled](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.ts) calls [measureDoubledPlanarArea](../../../src/internal/planar-area/measureDoubledPlanarArea.ts). That function does the whole calculation, and the callers inside the package import it directly. [planarRingFailure](../../../src/internal/planar-region/planarRingFailure.ts) refuses flat rings with it, and [erodePlan](../../../src/internal/environment-runtime/erodePlan.ts) reads the winding. [provePartSeam](../../../src/internal/part-model/provePartSeam.ts) compares the windings of the two rings of a seam with it.

The focused local check passed.

`src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts#measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings`

`src/internal/planar-area/sumDoubledArea.test.ts#keeps a far-translated unit square exact and a collinear ring at zero`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The sum is returned as it stands, without a division and a later doubling.
- Shape construction: Reviewed and rejected. The closing edge adds one product pair and no face.
- Spatial queries: Reviewed and rejected. Every edge contributes. A box test could not tell the winding.
- Coupling: Reviewed and applied. The exact sum brings all coordinates to one grid, so its terms add as integers.
- Numerical decisions: Reviewed and applied. The bound counts at most n + 4 roundings per product and is doubled to cover its own rounding. A sum within the bound takes one exact pass over n edges, which also proves a zero.
- Approximation: Reviewed and rejected. The result is one rounding of the exact value, or the ordinary sum whose error is within the bound. Infinity marks an overflow and says nothing about the winding.

`src/internal/planar-area/sumDoubledArea.test.ts#measures a ring spanning the whole binary64 range without overflow` and `src/internal/planar-area/sumDoubledArea.test.ts#falls back to the untranslated frame when translation overflows` cover the exact path. A comparison with integer sums over many nearly flat rings is missing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept between calls, and the ring is only read. A changed first point moves the frame of the products, and its undo moves the frame back and gives the former bits. No case checks that.

- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureTuples

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The operation measures the same signed area for points given as pairs of numbers. The result has the square of their unit. A repeated closing point adds nothing.

[AutoMovieGeometryPlanarArea.measureTuples](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.ts) calls [measureTuplePlanarArea](../../../src/internal/planar-area/measureTuplePlanarArea.ts). Recovery sorts and orients section loops with it in `packages/recovery/src/internal/section-connectivity/extractRecoveryMeshSections.ts`, `packages/recovery/src/internal/section-connectivity/observeRecoverySection.ts`, `packages/recovery/src/internal/level-sections/traceRecoveryLevelRegions.ts` and `packages/recovery/src/internal/mesh-measurement/findRecoverySourceOrientation.ts`.

`src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts#measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings` compares pairs in both windings with a known area. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The pairs are read in place. Converting them would allocate n records before the same sum.
- Shape construction: Reviewed and rejected. One number is returned.
- Spatial queries: Reviewed and rejected. Every edge contributes.
- Coupling: Reviewed and applied. One pass translates and sums the 2n products.
- Numerical decisions: Reviewed and applied. The rounding bound and the exact sum are those of `measure`, because all three operations share one function.
- Approximation: Reviewed and applied. The exact sum is halved before its one rounding.

No case compares pairs and records of one ring by their bits, and no case measures a repeated closing point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept between calls, and the pairs are only read. Any changed point needs a new sum. The sum depends on the pairs alone, so an undo gives the former bits. No case changes a coordinate and restores it.

- satisfied: true

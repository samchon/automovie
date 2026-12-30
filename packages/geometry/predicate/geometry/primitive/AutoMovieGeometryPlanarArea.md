# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryPlanarArea.measure](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.ts), through [measurePlanarArea.ts](../../../src/internal/planar-area/measurePlanarArea.ts), reads object corners in winding order for a signed area in square metres. The closing edge participates even when the caller omits a repeated endpoint.

[AutoMovieGeometryPlanarArea.test.ts](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts) is the public control for reversal, translation and short rings. Include a triangle whose area fits although its double overflows. The cited results predate the range change.

The current changes remain unverified. Independent controls and affected consumer suites remain unverified for this page.

Related assertions appear in `src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts#measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Below three corners the answer costs zero cross products. Otherwise sumDoubledArea requests halving with no centroid, mesh or mass calculation.
- Shape construction: A fan about the first corner computes the net area even for crossing walks. Triangulation would introduce unused faces.
- Spatial queries: The order supplies both neighbours. A spatial search cannot remove an arbitrary edge contribution.
- Coupling: [sumCrossProducts](../../../src/internal/planar-area/sumCrossProducts.ts) combines two products per edge in order. The exact branch incorporates the half in the grid exponent before rounding.
- Numerical decisions: The absolute product sum bounds cancellation. When the sign is uncertain or the sum overflows, accumulate the original dyadic determinants and round once.
- Approximation: Compare signed results to independent rational areas, including a clockwise triangle with finite half area. No fitted outline intervenes.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The ordinary scan holds constant storage. Only an uncertain ring needs a local grid of twice the corner count. Moving or restoring a corner changes its incident edges and can change the translation origin. Compare both orders with a fresh sum.

- satisfied: false

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureDoubled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryPlanarArea.measureDoubled](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.ts), through [measureDoubledPlanarArea.ts](../../../src/internal/planar-area/measureDoubledPlanarArea.ts), supplies the signed determinant sum to winding and area comparisons. The same ordered edges describe a concave boundary or a crossing ring.

[AutoMovieGeometryPlanarArea.test.ts](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts) provides the winding control. A collinear ring spanning opposite binary64 extremes also needs an exact zero control. The cited results predate the range change.

Related assertions appear in `src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts#measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Request the determinant sum directly, avoiding both a division and a later doubling. There are zero shape builds and mass aggregations.
- Shape construction: Closing the last edge to the first creates no cap or triangles.
- Spatial queries: Every directed edge contributes. A box test cannot establish net winding.
- Coupling: The common grid of finiteBinary64Grid gives the same squared unit to all terms. No linear system is required.
- Numerical decisions: [sumCrossProducts](../../../src/internal/planar-area/sumCrossProducts.ts) uses the sum of absolute products and a path of at most n + 4 roundings. The extra factor two covers rounding that bound. An uncertain or overflowing result invokes one exact sum over n edges.
- Approximation: Check signs against integer shoelace sums near cancellation. A magnitude that overflows still uses the documented positive Infinity sentinel, which cannot certify orientation.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One scalar scan replaces building a polygon index. No ring survives the call. Check reversed winding, a changed first corner and its restoration against fresh object records.

- satisfied: false

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureTuples

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryPlanarArea.measureTuples](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.ts), through [measureTuplePlanarArea.ts](../../../src/internal/planar-area/measureTuplePlanarArea.ts), passes tuple slots 0 and 1 to the same signed area law, preserving squared input units and winding for both open lists and repeated closing vertices.

[AutoMovieGeometryPlanarArea.test.ts](../../../src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts) is the tuple versus record comparison. Include a thin displaced ring and a self-crossing walk with cancelling lobes. The cited results predate the range change.

Related assertions appear in `src/geometry/primitive/AutoMovieGeometryPlanarArea.test.ts#measures signed polygon area and doubled area across scales, windings, offsets and degenerate rings`.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Index the tuples directly. A conversion control would allocate n point records before the same n edge contributions. Neither mass nor a solid enters.
- Shape construction: The return value is a scalar. No sampled surface or join is required.
- Spatial queries: No index can replace the ordered walk through the tuple pairs.
- Coupling: Translation and accumulation share one pass on ordinary data. The [shared area kernel](../../../src/internal/planar-area/sumCrossProducts.ts) uses twice the common coordinate exponent minus one.
- Numerical decisions: Compare the filtered sign to exact integer products. A single exceptional ring invokes one grid conversion, including when opposite coordinates overflow subtraction.
- Approximation: Halving an already overflowed sum would discard finite area. The exceptional path rounds the requested area directly. Compare both orientations with an independent signed reference.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Only a cancellation or range failure needs the local coordinate and integer arrays. The input tuples remain borrowed for one call. Change one axis and undo it, checking parity with a fresh record ring.

- satisfied: false

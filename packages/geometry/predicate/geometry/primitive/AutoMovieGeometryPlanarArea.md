# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measure` forwards the ring to `src/internal/planar-area/measurePlanarArea.ts#measurePlanarArea`, which calls `sumDoubledArea.ts#sumDoubledArea` with halving enabled. It owns shared signed planar area measurement in Geometry, imports only `@automovie/interface` plus internal helpers, and performs no volume, mass or inertia calculation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the signed area is requested; rings shorter than three corners return zero immediately, otherwise each edge contributes one cross product.
- Shape construction: Inapplicable to measuring existing ring coordinates; no faces or shapes are built.
- Spatial queries: Inapplicable; the shoelace-style sum reads all corners in one linear pass.
- Coupling: The closing edge is coupled to the first corner through `sumCrossProducts.ts`, and overflow or unresolved cancellation couples the fast sum to the exact dyadic grid fallback in `sumDoubledArea.ts`.
- Numerical decisions: `sumCrossProducts.ts` translates by the first corner and compares the total against an error bound (`2 * (n + 4)` rounding steps); when unresolved or overflowing, `finiteBinary64Grid` evaluates the exact determinant sum and rounds the dyadic quotient.
- Approximation: No approximation; the result is either a certified binary64 shoelace sum or the exact dyadic quotient, with `Infinity` for overflowing area as documented.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; the exact grid is built only when the certified fast path fails, and no result or grid is retained between calls.
- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureDoubled

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measureDoubled` forwards the ring to `src/internal/planar-area/measureDoubledPlanarArea.ts#measureDoubledPlanarArea`, which calls `sumDoubledArea.ts#sumDoubledArea` without halving. It owns shared doubled signed area measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only twice the signed area is requested; one linear cross-product pass over ring corners.
- Shape construction: Inapplicable; no shape construction.
- Spatial queries: Inapplicable; direct shoelace sum.
- Coupling: Closure couples last and first corners; unresolved rounding couples the centered fast sum to exact dyadic determinant summation in `sumDoubledArea.ts`.
- Numerical decisions: The centered sum is certified by `sumCrossProducts`'s error bound; the fallback uses exact `finiteBinary64Grid` arithmetic and `roundDyadicQuotient` for the doubled scale.
- Approximation: No approximation; exact dyadic fallback and the documented finite/infinite range behavior apply.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless per call; no cached sums or prepared grid survive the call.
- satisfied: true

# src/geometry/primitive/AutoMovieGeometryPlanarArea.ts#AutoMovieGeometryPlanarArea.measureTuples

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`measureTuples` forwards XY tuple rings to `src/internal/planar-area/measureTuplePlanarArea.ts#measureTuplePlanarArea`, which calls `sumDoubledArea.ts` with coordinate indices `0, 1` and halving. It owns the shared tuple-ring area measurement in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the signed area is requested; tuples are read directly with the same surrounding algorithm as `measure`.
- Shape construction: Inapplicable; no shapes are constructed.
- Spatial queries: Inapplicable; linear shoelace traversal.
- Coupling: Shared `sumDoubledArea` couples tuple coordinates to the closing edge and to exact fallback when rounding is unresolved.
- Numerical decisions: Same certified centered sum and dyadic grid fallback as `measure`, using numeric indices instead of named axes.
- Approximation: No approximation; exact fallback applies in the uncertain band.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cross-call state or cache; grid work is performed only when needed by the uncertain-band path.
- satisfied: true

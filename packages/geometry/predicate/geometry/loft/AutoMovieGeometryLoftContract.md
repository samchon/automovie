# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.stations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`stations` forwards producer, values and least rise to `src/internal/loft/engineLoftContract.ts#stations`, checking finite strictly increasing stations (at least two, each rise >= least) and returning the same branded values or throwing. It owns shared loft station contract admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only contract admission/branding of the supplied stations is requested; linear scan of values against the least rise.
- Shape construction: Inapplicable; validation only, no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Station count, finite ordering and minimum adjacent rise are coupled to the producer-named error message; invalid inputs throw without clamping.
- Numerical decisions: Binary64 comparisons in `engineLoftContract.stations`.
- Approximation: No approximation; the contract admits or refuses exactly under the stated comparisons.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns the same values array branded without copying or caching.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`jet` forwards producer, values and magnitude bound to `src/internal/loft/engineLoftContract.ts#jet`, checking finite values within `bound` and returning the same branded values or throwing. It owns shared loft jet contract admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only jet admission/branding is requested; one pass comparing each value magnitude against `bound`.
- Shape construction: Inapplicable; validation only, no shape constructed.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: Values and bound are coupled to the producer-named failure; invalid entries throw without clamping.
- Numerical decisions: Binary64 magnitude/bound comparisons in `engineLoftContract.jet`.
- Approximation: No approximation; exact admission under the stated bound.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns branded same array without copying or caching.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.ring

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`ring` forwards producer, layer and points to `src/internal/loft/engineLoftContract.ts#ring`, checking finite points with nonzero horizontal shoelace area in XZ and returning the same branded points or throwing. It owns shared loft ring contract admission in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only ring admission/branding is requested; computes the XZ shoelace area over points and checks finite values.
- Shape construction: Validates the ring encloses nonzero planar area in X/Z; no mesh or surface is built by the check.
- Spatial queries: Inapplicable; direct shoelace sum, no spatial search.
- Coupling: Point order, X/Z coordinates and non-zero area requirement couple to refusal; producer/layer appear in the thrown message.
- Numerical decisions: Binary64 shoelace sum in `engineLoftContract.ring`.
- Approximation: Exact admission under the implementation's shoelace zero test; no clamping.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns the same branded points reference without copying or caching.
- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.splineGap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`splineGap` forwards station values to `src/internal/loft/engineLoftContract.ts#splineGap`, returning `SPLINE_GAP_SHARE` of their total span as the least rise for a C2 natural spline chain. It owns shared loft spline-gap policy evaluation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One least-rise scalar is requested; endpoints/span difference times `SPLINE_GAP_SHARE`.
- Shape construction: Inapplicable; scalar policy computation only.
- Spatial queries: Inapplicable; no spatial search used.
- Coupling: First/last station span and exported `SPLINE_GAP_SHARE` constant are coupled; inputs must be increasing with at least two values.
- Numerical decisions: Binary64 span scaling in `engineLoftContract.splineGap`.
- Approximation: The share is a declared relative spacing policy for supported physical scales, explicitly not an overflow/underflow proof as documented; no hidden refinement.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.determinantOfRows

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`determinantOfRows` forwards three rows to `src/internal/matrix/matrix3.ts#determinantOfRows`, expanding along the first row with exact dyadic minors in extreme/cancelling cases. It owns row-major 3x3 determinant computation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the determinant is requested; the ordinary path evaluates three cofactor terms, with exact dyadic minors on extreme or cancelling products.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Cofactors share the row entries; cancellation handling couples the ordinary expansion to the exact dyadic fallback.
- Numerical decisions: Binary64 expansion with exact dyadic minor fallback in `matrix3.ts`; conditioning and near-zero refusal stay with the caller.
- Approximation: Exact determinant sign is preserved; magnitude is binary64-rounded once in the fallback.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; no cache or retained state exists between calls.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.skew

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`skew` forwards a vector to `src/internal/matrix/matrix3.ts#skew`, returning the fresh 3x3 cross-product matrix. It owns skew-matrix construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the nine matrix entries are requested; constant-size arrangement and negation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: All nine entries come from the same three components with antisymmetric structure coupled by construction.
- Numerical decisions: Exact binary64 component copies/negations; wrong input length throws.
- Approximation: No approximation beyond exact representation of the supplied components.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; returns a fresh array per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`multiply` forwards two row-major 3x3 matrices to `src/internal/matrix/matrix3.ts#multiply`, returning a fresh matrix product. It owns row-major 3x3 multiplication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One matrix product is requested; 27 products and 18 sums.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Row-column products couple left and right entries into each output entry; overflowing products or partial sums throw.
- Numerical decisions: Binary64 multiply/add in `matrix3.ts` with explicit overflow throws; wrong input lengths throw.
- Approximation: No approximation beyond binary64 arithmetic; failures are explicit.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh output array per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.transpose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`transpose` forwards a row-major 3x3 matrix to `src/internal/matrix/matrix3.ts#transpose`, returning a fresh transposed array. It owns 3x3 transpose in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the transposed entries are requested; nine copies.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Off-diagonal entries are swapped symmetrically while diagonal entries remain in place.
- Numerical decisions: Exact binary64 field copies; wrong input length throws.
- Approximation: No approximation; exact transpose.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh array per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.apply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`apply` forwards a row-major 3x3 matrix and vector to `src/internal/matrix/matrix3.ts#apply`, returning a fresh Cartesian triple. It owns 3x3 matrix-vector application in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One transformed vector triple is requested; nine products and six sums.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Each output component couples three matrix entries with three vector components; overflowing products or sums throw.
- Numerical decisions: Binary64 multiply/add in `matrix3.ts` with overflow throws; wrong lengths throw.
- Approximation: No approximation beyond binary64 arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh tuple per call, no cache.
- satisfied: true

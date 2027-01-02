# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`identity` forwards to `src/internal/matrix/matrix4.ts#identity`, returning a fresh column-major 4x4 identity matrix. It owns column-major matrix construction in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the sixteen identity entries are requested; constant-size work.
- Shape construction: Inapplicable; matrix entries only, no shape geometry.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Diagonal/off-diagonal identity entries are fixed by the column-major convention.
- Numerical decisions: Exact binary64 0/1 entries.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh array per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.compose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`compose` forwards translation, unit rotation quaternion and per-axis scale to `src/internal/matrix/matrix4.ts#compose`, returning a column-major affine matrix applying scale, then rotation, then translation. It owns TRS matrix composition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One 4x4 affine matrix is requested; rotation-matrix products scaled per basis column plus translation assignment.
- Shape construction: Inapplicable; an affine matrix is built, not a surface shape.
- Spatial queries: Inapplicable; no spatial query structure is used.
- Coupling: Each basis column couples its per-source scale with the rotation columns; zero scale collapses its basis column as documented.
- Numerical decisions: Binary64 quaternion rotation conversion and scale product in `matrix4.ts`; input quaternion is assumed unit.
- Approximation: No approximation beyond binary64 composition; scale/rotation semantics are exact as defined.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh matrix per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`multiply` forwards two column-major matrices to `src/internal/matrix/matrix4.ts#multiply`, returning a fresh product where the right-hand transform acts first. It owns 4x4 matrix multiplication in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One 4x4 product is requested; 64 products and 48 sums.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Each output entry couples a row of the left matrix with a column of the right; right acts first by convention.
- Numerical decisions: Binary64 products/sums in `matrix4.ts`.
- Approximation: No approximation beyond binary64 rounding.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh matrix per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.position

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`position` forwards a column-major affine matrix to `src/internal/matrix/matrix4.ts#position`, returning the translation entries as a fresh vector. It owns affine translation readback in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the three translation scalars are requested; direct reads of the translation column.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Translation entries are coupled to the affine column-major storage convention.
- Numerical decisions: Exact binary64 copies.
- Approximation: No approximation.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.transformPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`transformPoint` forwards a column-major affine matrix and point to `src/internal/matrix/matrix4.ts#transformPoint`, applying basis columns and translation. It owns affine point mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One transformed point triple is requested; three basis-column products plus translation.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Basis columns and translation are coupled for the affine point; source and destination frames follow the matrix.
- Numerical decisions: Binary64 multiplications/additions in `matrix4.ts`.
- Approximation: No approximation beyond binary64 arithmetic.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.transformDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`transformDirection` forwards a column-major affine matrix and direction to `src/internal/matrix/matrix4.ts#transformDirection`, applying basis columns without translation or normalization. It owns affine direction mapping in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One transformed direction triple is requested; three basis-column products with no translation or normalization.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Translation is deliberately excluded while scale/shear in the linear columns couples into the direction as documented.
- Numerical decisions: Binary64 multiplications/additions in `matrix4.ts`.
- Approximation: No approximation beyond binary64 arithmetic; result is explicitly unnormalized.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh vector per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.invert

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`invert` forwards a column-major 4x4 matrix to `src/internal/matrix/matrix4.ts#invert`, returning a fresh inverse or null when singular/overflowing, with exact minors for extreme or uncertain determinants. It owns 4x4 inversion in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: Only the inverse or null is requested; cofactors/adjugate and determinant with exact-minor fallback for extreme or uncertain cases.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Matrix entries and determinant/cofactor reductions are coupled; singular or overflowing inverses return null.
- Numerical decisions: Binary64 inversion with exact-minor fallback in `matrix4.ts`; overflow/uncertain determinant yields null.
- Approximation: No approximation of inverse validity; null is returned when singular, overflowing or unresolved.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh array or null per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.normalMatrix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`normalMatrix` forwards a column-major 4x4 matrix to `src/internal/matrix/matrix4.ts#normalMatrix`, returning the row-major 3x3 inverse-transpose of the linear block or null. It owns normal-matrix derivation in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One 3x3 normal matrix is requested; linear-block inverse/transpose computation with singular/overflow return null.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: The linear block's inverse and transpose are coupled to produce the row-major normal transform.
- Numerical decisions: Binary64 inverse/cofactor arithmetic in `matrix4.ts`; null on singular or overflowing entries.
- Approximation: No approximation beyond binary64 arithmetic; refusal is explicit as null.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh array or null per call, no cache.
- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.decompose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand
`decompose` forwards a column-major affine matrix to `src/internal/matrix/matrix4.ts#decompose`, returning translation, unit rotation and scale (negative X scale on mirror) with documented collapsed/sheared handling. It owns 4x4 transform decomposition in Geometry and performs no volume, mass or inertia work.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency
- Requested properties: One decomposition record is requested; basis-column norms, determinant sign and quaternion extraction.
- Shape construction: Inapplicable; no geometric shape is constructed.
- Spatial queries: Inapplicable; no spatial search structure is used.
- Coupling: Scale lengths, mirror sign and rotation are coupled per basis; collapsed columns are completed from surviving directions and sheared bases keep X/X-Y plane rules.
- Numerical decisions: Binary64 column norms, cross products and quaternion recovery in `matrix4.ts`; subnormal column error is documented.
- Approximation: No approximation beyond binary64 rounding; sheared basis has no exact TRS and follows the documented projection rule.
- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation
Stateless; fresh result per call, no cache.
- satisfied: true

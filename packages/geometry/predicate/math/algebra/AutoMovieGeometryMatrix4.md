# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.identity

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns column-major 4x4 identity matrix creation in `src/internal/matrix/matrix4/identity.ts` matching glTF and `three.js` storage order without caller-specific rules. Earlier checks verified identity entries, multiplicative unit behavior, and fresh-allocation identity in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts` (earlier Geometry result `6354/6354`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/identity.ts`; constructs only the 16-element identity array.
- Shape construction: Reviewed and inapplicable; constant matrix literal.
- Spatial queries: Reviewed and inapplicable; constant-time literal.
- Coupling: Reviewed and applied in closed form with zero arithmetic.
- Numerical decisions: Reviewed and applied; exact IEEE-754 integers `0` and `1` verified in `AutoMovieGeometryMatrix4.test.ts`.
- Approximation: Reviewed and inapplicable; exact constant matrix.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; returns a fresh 16-element array so caller edits never alias (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.compose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns TRS-to-column-major 4x4 affine matrix composition in `src/internal/matrix/matrix4/compose.ts` without caller-specific rules. Verified across scales `1e-3..1e3`, rotations, translations, and round-trips through `decompose` in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/compose.ts`; fills all 16 column-major entries directly via fused quaternion-to-basis-plus-scale arithmetic, saving two full 4x4 matrix multiplies compared to `T * R * S`.
- Shape construction: Reviewed and inapplicable; affine matrix construction.
- Spatial queries: Reviewed and inapplicable; constant-time construction.
- Coupling: Reviewed and applied via closed-form fused TRS formula with bottom row `[0, 0, 0, 1]`.
- Numerical decisions: Reviewed and applied; matches `three.js` binary64 rounding under the contracted unit-quaternion input and round-trips through `decompose` across `1e-3..1e3`.
- Approximation: Reviewed and inapplicable; exact algebraic composition formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; reads `t`, `r`, and `s` without mutation and allocates one fresh 16-element array (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns general column-major 4x4 matrix multiplication in `src/internal/matrix/matrix4/multiply.ts` for affine and projective transforms across all packages without caller-specific rules. Verified for identity, `T * S`, associativity with `transformPoint` across `1e-3..1e3`, and projective inverse identities in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/multiply.ts`; computes all 16 entries required for general affine and projective 4x4 matrices into one fresh 16-element array.
- Shape construction: Reviewed and inapplicable; matrix algebra only.
- Spatial queries: Reviewed and inapplicable; constant-time 4x4 product.
- Coupling: Reviewed and applied via direct closed-form 4x4 product.
- Numerical decisions: Reviewed and applied; preserves standard binary64 rounding per documented contract, verified in `AutoMovieGeometryMatrix4.test.ts`.
- Approximation: Reviewed and inapplicable; exact binary64 matrix product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; leaves operands untouched and returns one fresh 16-element array (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.position

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns reading the translation column of a column-major affine 4x4 matrix in `src/internal/matrix/matrix4/position.ts` without caller-specific rules. The input is any such matrix, and the result is the point to which it carries the origin. A request for the place alone needs neither rotation nor scale, which `decompose.ts` gives together with it. The layout of the matrix is known here, so no reader has to know its indices. The public cases have not run on this revision.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/position.ts`; reads only entries `m[12]`, `m[13]`, `m[14]` without decomposing rotation or scale.
- Shape construction: Reviewed and inapplicable; coordinate extraction only.
- Spatial queries: Reviewed and inapplicable; constant-time read.
- Coupling: Reviewed and applied as direct 3-entry read with zero floating-point operations.
- Numerical decisions: Reviewed and applied; exact bitwise copy verified in `AutoMovieGeometryMatrix4.test.ts`.
- Approximation: Reviewed and inapplicable; exact extraction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; allocates a fresh `IAutoMovieVector3` record so caller edits do not alias `m` (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.transformPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns affine point transformation through a column-major 4x4 matrix in `src/internal/matrix/matrix4/transformPoint.ts` without caller-specific rules. Verified for translation, rotation, and composition compatibility across scales `1e-3..1e3` in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/transformPoint.ts`; computes only the three affine coordinates from the 3x4 affine block without reading or dividing by a projective `w` row.
- Shape construction: Reviewed and inapplicable; point transform only.
- Spatial queries: Reviewed and inapplicable; constant-time affine transform.
- Coupling: Reviewed and applied directly in 9 multiplications and 9 additions.
- Numerical decisions: Reviewed and applied; exact binary64 affine transform verified across `1e-3..1e3` in `AutoMovieGeometryMatrix4.test.ts`.
- Approximation: Reviewed and inapplicable; exact affine formula.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; leaves `m` and `p` untouched and returns a fresh `IAutoMovieVector3` (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.transformDirection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns direction transformation through the 3x3 linear block of a column-major 4x4 matrix in `src/internal/matrix/matrix4/transformDirection.ts` without caller-specific rules. Verified for translation independence and agreement with `transformPoint(p) - position(m)` across `1e-3..1e3` in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/transformDirection.ts`; reads only the 9 upper-left linear entries and skips the translation column and bottom row.
- Shape construction: Reviewed and inapplicable; direction transform only.
- Spatial queries: Reviewed and inapplicable; constant-time linear map.
- Coupling: Reviewed and applied directly in 9 multiplications and 6 additions.
- Numerical decisions: Reviewed and applied; preserves binary64 linear map without normalizing by contract (`AutoMovieGeometryMatrix4.test.ts`).
- Approximation: Reviewed and inapplicable; exact linear map.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; leaves inputs untouched and returns a fresh `IAutoMovieVector3` (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.invert

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns general column-major 4x4 matrix inversion in `src/internal/matrix/matrix4/invert.ts` for sheared affine, mirrored, and projective matrices without caller-specific rules. Earlier checks passed on sheared compositions across `1e-3..1e3`, reflections, projective matrices, extreme underflowing/overflowing minors, and singular refusals in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts` and `src/internal/matrix/matrix4/invert.test.ts` (earlier results `58/58` and `343/343`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/invert.ts`; reuses all 18 2x2 sub-determinants across all 16 adjugate cofactors and reuses the first four cofactors directly for `det` without a separate transpose pass, triggering exact dyadic fallback only when `needsExactMinor` or determinant cancellation fires.
- Shape construction: Reviewed and inapplicable; 4x4 matrix inversion.
- Spatial queries: Reviewed and inapplicable; constant-time algebra.
- Coupling: Reviewed and applied via shared 2x2 minor expansion and adjugate division.
- Numerical decisions: Reviewed and previously verified in `src/internal/matrix/matrix4/invert.ts` (`needsExactMinor` + `exactMatrix` bounded dyadic fallback, earlier results `58/58` and `343/343`): handles representable tiny-scale matrices (e.g. `1e-110`) and uncertain near-canceling minors via exact dyadic arithmetic while returning `null` for singular or truly overflowing inverses.
- Approximation: Reviewed and inapplicable; exact cofactor inversion formula in binary64 with exact dyadic fallback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; leaves `m` untouched and scales `out[i]` in place (`AutoMovieGeometryMatrix4.test.ts`, `matrix4/invert.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.normalMatrix

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns computing the row-major 3x3 normal matrix (`A^-T`) of a column-major 4x4 transform in `src/internal/matrix/matrix4/normalMatrix.ts` without caller-specific rules. Earlier checks verified `(A^-T n) . (A t) === n . t` under shear and reflection, extreme underflowing/overflowing minors, and singular refusals in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts` (earlier results `58/58` and `343/343`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `matrix4/normalMatrix.ts`; reads only the 9 upper-left linear entries and computes the 3x3 cofactor matrix directly in row-major order without inverting the full 4x4 matrix or running a separate transpose pass.
- Shape construction: Reviewed and inapplicable; 3x3 linear matrix operation.
- Spatial queries: Reviewed and inapplicable; constant-time algebra.
- Coupling: Reviewed and applied via direct 3x3 cofactor-over-determinant evaluation.
- Numerical decisions: Reviewed and previously verified in `src/internal/matrix/matrix4/normalMatrix.ts` (`needsExactMinor` + `Math.abs(det) <= 64 * Number.EPSILON * bound` -> `exactMatrix(..., 3, "inverse")`, earlier results `58/58` and `343/343`): handles representable tiny-scale and uncertain near-canceling 3x3 linear blocks via exact dyadic arithmetic while returning `null` for singular or truly overflowing normal matrices.
- Approximation: Reviewed and inapplicable; exact cofactor formula for `A^-T` with exact dyadic fallback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; allocates `out` once and skips all 18 4x4 sub-minors (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.decompose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns decomposing a column-major affine 4x4 matrix into translation, unit quaternion rotation, and signed scale in `src/internal/matrix/matrix4/decompose.ts` without caller-specific rules. Verified across all four Shepperd quaternion branches, collapsed single/double/triple axes, tiny scales (`1e-20`), subnormal (`Number.MIN_VALUE`) rank-1/2/3 bases, mirrored weak axes, and sheared subnormal columns in `src/math/algebra/AutoMovieGeometryMatrix4.test.ts` and `matrix4/decompose.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `src/internal/matrix/matrix4/decompose.ts` (earlier results `58/58` and `343/343`): scalar TRS decomposition path reduces matrix element reads from `21` to `12` without intermediate temporary vector/matrix allocations (`AutoMovieGeometryMatrix4.test.ts` and `matrix4/decompose.test.ts`).
- Shape construction: Reviewed and inapplicable; 4x4 TRS decomposition.
- Spatial queries: Reviewed and inapplicable; algebraic matrix decomposition.
- Coupling: Reviewed and applied via scalar column extraction and quaternion normalization.
- Numerical decisions: Reviewed and applied; handles negative determinants, zero scales, and extreme scales with bounded exact fallback (`matrix4/decompose.test.ts`).
- Approximation: Reviewed and inapplicable; exact TRS factorization.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests with zero global, `WeakMap`, input-attached, or argument-passed caches; reads `m` without mutation and returns fresh `position`, `rotation`, and `scale` records (`AutoMovieGeometryMatrix4.test.ts`).

- satisfied: true

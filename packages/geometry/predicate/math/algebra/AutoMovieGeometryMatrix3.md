# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.determinantOfRows

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns deterministic 3x3 row-major determinant evaluation in `src/internal/matrix/matrix3/determinantOfRows.ts` so Cramer's-rule and Jacobian callers round identically without caller-specific rules. Earlier checks verified `det(A * B) === det(A) * det(B)`, `det(A^T) === det(A)` across `1e-3..1e3`, and IEEE nonfinite propagation in `src/math/algebra/AutoMovieGeometryMatrix3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `determinantOfRows.ts`; evaluates the scalar determinant directly in one fixed first-row cofactor expansion with zero allocations.
- Shape construction: Reviewed and inapplicable; scalar 3x3 determinant.
- Spatial queries: Reviewed and inapplicable; constant-time algebra.
- Coupling: Reviewed and applied in closed form (9 muls, 3 subs, 2 add/subs).
- Numerical decisions: Reviewed and applied in `src/internal/matrix/matrix3/determinantOfRows.ts` and `exactMatrix.ts` (earlier result `58/58`): adds exact bounded dyadic fallback for extreme and uncertain minors so mixed-scale `1e-200`/`1e200` and near-singular 3x3 determinants keep exact sign and representable magnitude (`AutoMovieGeometryMatrix3.test.ts`).
- Approximation: Reviewed and inapplicable; exact algebraic determinant with bounded dyadic fallback.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless, allocation-free constant-time evaluator reading rows without mutation (`AutoMovieGeometryMatrix3.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `determinantOfRows.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.skew

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns building the row-major 3x3 skew-symmetric cross-product matrix `[u]_x` in `src/internal/matrix/matrix3/skew.ts` without caller-specific rules. Earlier checks verified `skew(u) * v === u x v`, `skew(u)^T === -skew(u)` across `1e-3..1e3`, and malformed-length refusal in `src/math/algebra/AutoMovieGeometryMatrix3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `skew.ts`; returns one fresh 9-entry literal array directly after checking `vector.length === 3`.
- Shape construction: Reviewed and inapplicable; 3x3 matrix construction.
- Spatial queries: Reviewed and inapplicable; constant-time construction.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; performs only exact sign flips with zero rounding or overflow hazard, previously verified in `AutoMovieGeometryMatrix3.test.ts`.
- Approximation: Reviewed and inapplicable; exact skew-symmetric operator.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; reads `vector` without mutation and returns a fresh 9-element array (`AutoMovieGeometryMatrix3.test.ts`). Direct construction builds no spatial, loft, winding, or skin index, and firsthand source audit of `skew.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.multiply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns finite row-major 3x3 matrix multiplication in `src/internal/matrix/matrix3/multiply.ts` without caller-specific rules. Earlier checks verified `(A * B) * v === A * (B * v)`, `(A * B)^T === B^T * A^T`, `det(A * B) === det(A) * det(B)` across `1e-3..1e3`, wrong-length refusal, and overflowing-product refusal in `src/math/algebra/AutoMovieGeometryMatrix3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `multiply.ts`; computes only the 9 row-major product entries into one fresh 9-element array.
- Shape construction: Reviewed and inapplicable; 3x3 matrix product.
- Spatial queries: Reviewed and inapplicable; constant-time 27-multiply product.
- Coupling: Reviewed and applied in direct triple-loop matrix multiplication.
- Numerical decisions: Reviewed and applied; checks `overflowsBinary64(term) || overflowsBinary64(result[3 * row + column])` and throws `SolverRefusal("nonfinite", ...)` on any overflowing product or partial sum, previously verified on `1e200 * 1e200` in `AutoMovieGeometryMatrix3.test.ts`.
- Approximation: Reviewed and inapplicable; exact binary64 matrix product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; reads both operands without mutation and returns one fresh 9-element array (`AutoMovieGeometryMatrix3.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `multiply.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.transpose

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns transposing a row-major 3x3 matrix in `src/internal/matrix/matrix3/transpose.ts` without caller-specific rules. Earlier checks verified `(A^T)^T === A` (fresh copy), `(A * B)^T === B^T * A^T`, `skew(u)^T === -skew(u)`, and malformed-length refusal in `src/math/algebra/AutoMovieGeometryMatrix3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `transpose.ts`; returns one unrolled 9-element transposed array after validating `matrix.length === 9`.
- Shape construction: Reviewed and inapplicable; 3x3 matrix permutation.
- Spatial queries: Reviewed and inapplicable; constant-time index permutation.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and inapplicable; pure entry permutation with zero arithmetic, previously verified in `AutoMovieGeometryMatrix3.test.ts`.
- Approximation: Reviewed and inapplicable; exact transpose.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; returns a fresh unaliased 9-element array (`AutoMovieGeometryMatrix3.test.ts`). Direct permutation builds no spatial, loft, winding, or skin index, and firsthand source audit of `transpose.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.apply

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Geometry owns multiplying a row-major 3x3 matrix by a 3-vector in `src/internal/matrix/matrix3/apply.ts` without caller-specific rules. Earlier checks verified associativity `(A * B) * v === A * (B * v)`, `skew(u) * v === u x v` across `1e-3..1e3`, wrong-length refusal, and overflow refusal in `src/math/algebra/AutoMovieGeometryMatrix3.test.ts`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied in `apply.ts`; computes only the 3 result components into one fresh tuple.
- Shape construction: Reviewed and inapplicable; 3x3 matrix-vector product.
- Spatial queries: Reviewed and inapplicable; constant-time 9-multiply product.
- Coupling: Reviewed and applied in closed form.
- Numerical decisions: Reviewed and applied; checks `overflowsBinary64(term) || overflowsBinary64(result[row])` and throws `SolverRefusal("nonfinite", ...)` on overflow, previously verified on `1e200 * 1e200` in `AutoMovieGeometryMatrix3.test.ts`.
- Approximation: Reviewed and inapplicable; exact binary64 matrix-vector product.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Stateless across requests; reads inputs without mutation and allocates one fresh 3-tuple (`AutoMovieGeometryMatrix3.test.ts`). Direct evaluation builds no spatial, loft, winding, or skin index, and firsthand source audit of `apply.ts` confirms zero global, `WeakMap`, input-attached, or argument-passed caches.

- satisfied: true

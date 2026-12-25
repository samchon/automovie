# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`apply`, `matrix3/apply`, `overflowsBinary64`, `SolverRefusal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `apply` (src/math/algebra/AutoMovieGeometryMatrix3.ts:76) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`apply`, `matrix3/apply`, `overflowsBinary64`, `SolverRefusal`) was read in full. Method: row-major 3x3 matrix-vector product by definition, throwing `Error` for malformed lengths (`matrix.length !== 9 || vector.length !== 3`) and `SolverRefusal("nonfinite", ...)` when any product or partial sum overflows binary64. Its only numeral above 3 is `9` (3x3 entry count); there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix3.test.ts, 'satisfies row-major algebraic laws across scales, signs, and axes' and 'refuses malformed lengths and overflowing binary64 products, while determinantOfRows propagates IEEE nonfinite', verify `apply` across scales `1e-3`, `1`, `1e3`, mixed signs, all 3 axes, associativity `(AB)v = A(Bv)`, skew-cross identity, and malformed/overflow refusals through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.determinantOfRows

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`determinantOfRows`, `determinantOfRows`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `determinantOfRows` (src/math/algebra/AutoMovieGeometryMatrix3.ts:28) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`determinantOfRows`, `determinantOfRows`) was read in full. Method: cofactor expansion, cross-product matrix or transpose by definition; a wrong length throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix3.test.ts, 'satisfies row-major algebraic laws across scales, signs, and axes' and 'refuses malformed lengths and overflowing binary64 products, while determinantOfRows propagates IEEE nonfinite', verify `det(AB) = det(A)det(B)`, `det(A^T) = det(A)` across scales `1e-3`, `1`, `1e3`, and IEEE `NaN` propagation through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.multiply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`multiply`, `matrix3/multiply`, `overflowsBinary64`, `SolverRefusal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `multiply` (src/math/algebra/AutoMovieGeometryMatrix3.ts:52) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`multiply`, `matrix3/multiply`, `overflowsBinary64`, `SolverRefusal`) was read in full. Method: row-major 3x3 matrix multiplication by definition, throwing `Error` for malformed lengths (`!== 9`) and `SolverRefusal("nonfinite", ...)` when any product or partial sum overflows binary64. Its only numeral above 3 is `9` (3x3 entry count); there is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix3.test.ts, 'satisfies row-major algebraic laws across scales, signs, and axes' and 'refuses malformed lengths and overflowing binary64 products, while determinantOfRows propagates IEEE nonfinite', verify `multiply` across scales `1e-3`, `1`, `1e3`, associativity with `apply`, transpose reversal `(AB)^T = B^T A^T`, determinant multiplicativity, and malformed/overflow refusals through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.skew

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`skew`, `skew`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `skew` (src/math/algebra/AutoMovieGeometryMatrix3.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`skew`, `skew`) was read in full. Method: cofactor expansion, cross-product matrix or transpose by definition; a wrong length throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix3.test.ts, 'satisfies row-major algebraic laws across scales, signs, and axes' and 'refuses malformed lengths and overflowing binary64 products, while determinantOfRows propagates IEEE nonfinite', verify `skew(u)v = u x v` and `skew(u)^T = -skew(u)` across scales `1e-3`, `1`, `1e3` and wrong-length refusal through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.transpose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transpose`, `transpose`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `transpose` (src/math/algebra/AutoMovieGeometryMatrix3.ts:65) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transpose`, `transpose`) was read in full. Method: cofactor expansion, cross-product matrix or transpose by definition; a wrong length throws. Its numerals above 3 are those of that definition: `9` (src/internal/matrix/matrix3/transpose.ts:7), `6` (src/internal/matrix/matrix3/transpose.ts:12), `4` (src/internal/matrix/matrix3/transpose.ts:14), `7` (src/internal/matrix/matrix3/transpose.ts:15), `5` (src/internal/matrix/matrix3/transpose.ts:17).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix3.test.ts, 'satisfies row-major algebraic laws across scales, signs, and axes' and 'refuses malformed lengths and overflowing binary64 products, while determinantOfRows propagates IEEE nonfinite', verify `(AB)^T = B^T A^T`, involution `(A^T)^T = A` as a fresh copy, skew-symmetry, and wrong-length refusal through the public namespace.

- satisfied: true

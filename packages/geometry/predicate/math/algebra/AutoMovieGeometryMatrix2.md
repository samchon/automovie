# src/math/algebra/AutoMovieGeometryMatrix2.ts#AutoMovieGeometryMatrix2.inverse

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverse`, `inverse`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverse` (src/math/algebra/AutoMovieGeometryMatrix2.ts:31) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverse`, `inverse`) was read in full. Method: inversion by adjugate over determinant, cited as EJML `UnrolledInverseFromMinor_DDRM`; a singular input gives nonfinite entries, as stated. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `inverse` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/matrix/matrix2/inverse.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMatrix2.ts:31 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

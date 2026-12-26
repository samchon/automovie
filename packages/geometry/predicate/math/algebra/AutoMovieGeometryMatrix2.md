# src/math/algebra/AutoMovieGeometryMatrix2.ts#AutoMovieGeometryMatrix2.inverse

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverse`, `inverse`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverse` (src/math/algebra/AutoMovieGeometryMatrix2.ts:31) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverse`, `inverse`) was read in full. Method: inversion by adjugate over determinant, cited as EJML `UnrolledInverseFromMinor_DDRM`; a singular input gives nonfinite entries, as stated. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in `src/math/algebra/AutoMovieGeometryMatrix2.test.ts` across varied scales (`1e-4` to `1e4`), signs, and off-diagonal orientations verifying `A * A^-1 = I` without input mutation, and showing nonfinite entries for singular matrices as contracted.

- satisfied: true

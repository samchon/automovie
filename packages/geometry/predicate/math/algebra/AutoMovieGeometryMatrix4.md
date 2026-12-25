# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.compose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`compose`, `matrix4/compose`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `compose` (src/math/algebra/AutoMovieGeometryMatrix4.ts:43) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compose`, `matrix4/compose`) was read in full. Method: column-major TRS affine matrix assembly from unit quaternion rotation matrix scaled per basis column and translation in column 3 by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes' and 'Compose/decompose round trips recover authored position, scale and rotation across trace and largest-diagonal extraction branches', exercise `compose` across scales `1e-3`, `1`, `1e3`, axes, non-uniform and zero scales through the public namespace; the matrix always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.decompose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `decompose` holds 131 declarations (1604 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMatrix4.ts:114 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `decompose` holds 131 declarations (1604 lines) and was not read in full. 13 of 131 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/matrix/matrix4/decompose.ts:29), `5` (src/internal/matrix/matrix4/decompose.ts:29), `6` (src/internal/matrix/matrix4/decompose.ts:29), `8` (src/internal/matrix/matrix4/decompose.ts:30) (215 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'Compose/decompose round trips recover authored position, scale and rotation across trace and largest-diagonal extraction branches' and 'decomposition completes collapsed basis directions without dividing by zero; the existing rotated examples must recompose their surviving columns, and genuine tiny scales must remain nonzero', verify `decompose` across all rotation branches, scales from `Number.MIN_VALUE` and `1e-20` to unit, mirrored axes, and rank-0/1/2 collapsed bases through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.identity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`identity`, `identity`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `identity` (src/math/algebra/AutoMovieGeometryMatrix4.ts:31) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`identity`, `identity`) was read in full. Method: column-major affine matrix algebra by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'column-major matrix algebra supplies identity, TRS composition and ordered matrix multiplication' and 'preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes', verify `identity` returns fresh non-aliasing unit matrices through the public namespace; the result always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.multiply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`multiply`, `multiply`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `multiply` (src/math/algebra/AutoMovieGeometryMatrix4.ts:57) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`multiply`, `multiply`) was read in full. Method: column-major affine matrix algebra by definition. Its numerals above 3 are those of that definition: `16` (src/internal/matrix/matrix4/multiply.ts:7), `4` (src/internal/matrix/matrix4/multiply.ts:8).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes', verifies `transformPoint(m1 * m2, p) = transformPoint(m1, transformPoint(m2, p))` across scales `1e-3`, `1`, `1e3` and distinct axes through the public namespace; the product always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.position

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`position`, `position`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `position` (src/math/algebra/AutoMovieGeometryMatrix4.ts:67) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`position`, `position`) was read in full. Method: column-major affine matrix algebra by definition. Its numerals above 3 are those of that definition: `12` (src/internal/matrix/matrix4/position.ts:9), `13` (src/internal/matrix/matrix4/position.ts:9), `14` (src/internal/matrix/matrix4/position.ts:9).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes', calls `position` across scales `1e-3`, `1`, `1e3` and mixed signs through the public namespace; the translation vector always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.transformDirection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transformDirection`, `transformDirection`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `transformDirection` (src/math/algebra/AutoMovieGeometryMatrix4.ts:95) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transformDirection`, `transformDirection`) was read in full. Method: column-major affine matrix algebra by definition. Its numerals above 3 are those of that definition: `4` (src/internal/matrix/matrix4/transformDirection.ts:14), `8` (src/internal/matrix/matrix4/transformDirection.ts:14), `5` (src/internal/matrix/matrix4/transformDirection.ts:15), `9` (src/internal/matrix/matrix4/transformDirection.ts:15), `6` (src/internal/matrix/matrix4/transformDirection.ts:16).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes', verifies `transformDirection(m, p) = transformPoint(m, p) - position(m)` across scales `1e-3`, `1`, `1e3` and non-uniform scales through the public namespace; the direction always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryMatrix4.ts#AutoMovieGeometryMatrix4.transformPoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transformPoint`, `transformPoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `transformPoint` (src/math/algebra/AutoMovieGeometryMatrix4.ts:78) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transformPoint`, `transformPoint`) was read in full. Method: column-major affine matrix algebra by definition. Its numerals above 3 are those of that definition: `4` (src/internal/matrix/matrix4/transformPoint.ts:9), `8` (src/internal/matrix/matrix4/transformPoint.ts:9), `12` (src/internal/matrix/matrix4/transformPoint.ts:9), `5` (src/internal/matrix/matrix4/transformPoint.ts:10), `9` (src/internal/matrix/matrix4/transformPoint.ts:10).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryMatrix4.test.ts, 'preserves affine laws for position, transformPoint, transformDirection, multiply, and identity across scales and axes', verifies `transformPoint` under composed rotations, non-uniform scales, and translations across scales `1e-3`, `1`, `1e3` through the public namespace; the point always exists.

- satisfied: true

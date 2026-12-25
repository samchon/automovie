# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.axis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`axis`, `transform/axis`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `axis` (src/math/algebra/AutoMovieGeometryTransform.ts:64) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`axis`, `transform/axis`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Method: active unit-quaternion rotation `q (e_i, 0) q^-1` of the chosen basis axis `e_i`, with overflow recovery by exact power-of-two downscaling (`VECTOR_ROTATION_RESCALE = 16`, the first power of two above the worst-case `1 + 4 + 8 = 13` intermediate bound for unit quaternion components) and subnormal remainder preservation. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryTransform.test.ts, 'facing builds orthonormal frames across axes and scales and refuses zero or parallel directions', calls `axis` for `"x"`, `"y"`, and `"z"` across unrelated orientations and verifies unit length, mutual orthogonality, and right-handedness through the public namespace; the basis vector always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.compose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `compose` holds 58 declarations (757 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryTransform.ts:77 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compose` holds 58 declarations (757 lines) and was not read in full. 5 of 58 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6), `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryTransform.test.ts, 'compose chains parent translation and rotation while preserving child scale', calls `compose` through the public namespace on non-unit scales, translations, and a 90-degree rotation and verifies rotated child translation and preserved child scale; the composed transform always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.facing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `facing` holds 67 declarations (837 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryTransform.ts:55 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `facing` holds 67 declarations (837 lines) and was not read in full. 5 of 67 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/rotation/readBasisQuaternion.ts:40), `511` (src/internal/vectors/vector3/extremeScale.ts:4), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (64 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryTransform.test.ts, 'facing builds orthonormal frames across axes and scales and refuses zero or parallel directions', calls `facing` across unrelated origins, axes, and optional `along` hints through the public namespace and verifies right-handed orthonormal frames plus throws on zero or parallel directions.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.identity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`identity`, `identity`, `of`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `identity` (src/math/algebra/AutoMovieGeometryTransform.ts:27) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`identity`, `identity`, `of`) was read in full. Method: record assembly with identity rotation and unit scale defaults. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryTransform.test.ts, 'identity and of build fresh non-aliasing transform records with default unit scale', calls `identity` through the public namespace and verifies identity translation, rotation, unit scale, and fresh non-aliasing records; the result always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `of`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `of` (src/math/algebra/AutoMovieGeometryTransform.ts:38) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `of`) was read in full. Method: record assembly with identity rotation and unit scale defaults. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryTransform.test.ts, 'identity and of build fresh non-aliasing transform records with default unit scale', calls `of` with default and explicit scales through the public namespace; the record always exists.

- satisfied: true

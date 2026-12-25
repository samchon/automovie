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

The call closure (`compose`, `prepareCompose`, `of`, `add`, `rotateVector`, `multiply`, `normalize`, `readNormalizedQuaternion`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the parent and child transforms.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`compose`, `prepareCompose`, `of`) was read in full. Method: rigid frame product `parent . local` retaining the child's scale (`@reference` Drake `RigidTransform::operator*`), with scaled quaternion normalization (`2^-511`, `2^510`) and quaternion rotation (`VECTOR_ROTATION_RESCALE = 16`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryTransform.test.ts, 'compose chains parent translation and rotation while preserving child scale', calls `compose` through the public namespace on non-unit scales, translations, and a 90-degree rotation and verifies rotated child translation and preserved child scale; the composed transform always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.facing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`facing`, `perpendicularFrame`, `normalizeSurfaceFrame`, `quaternionFromBasis`, `readBasisQuaternion`, `normalizedBasisRecord`, `normalize`, `cross`, `length`, `of`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result is decided solely by the origin and direction vectors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`facing`, `perpendicularFrame`, `normalizeSurfaceFrame`, `quaternionFromBasis`, `readBasisQuaternion`) was read in full. Method: orthonormal plane basis (`@reference` build123d `Plane.__init__`) with Duff et al. (JCGT 2017) default perpendicular axis and Shepperd's basis-to-quaternion conversion. Throws when either direction is zero or parallel; no tolerance or iteration limit.

- satisfied: true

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

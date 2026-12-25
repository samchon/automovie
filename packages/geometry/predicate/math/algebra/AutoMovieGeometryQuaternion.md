# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `angle` holds 73 declarations (701 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:215 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `angle` holds 73 declarations (701 lines) and was not read in full. 5 of 73 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (92 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verifies `angle` at `0`, `pi/2`, and `pi` across cardinal and oblique axes through the public namespace; the angle always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angleAfterNormalize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `angleAfterNormalize` holds 75 declarations (769 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:229 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `angleAfterNormalize` holds 75 declarations (769 lines) and was not read in full. 5 of 75 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46) (92 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verifies `angleAfterNormalize` on non-unit scaled quaternions across cardinal and oblique axes through the public namespace; the angle always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.averageRotationsChordal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `averageRotationsChordal` holds 56 declarations (850 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:288 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `averageRotationsChordal` holds 56 declarations (850 lines) and was not read in full. 6 of 56 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/rotation/averageRotationsChordal.ts:23), `4` (src/internal/rotation/averageRotationsChordal.ts:38), `5` (src/internal/rotation/averageRotationsChordal.ts:39), `6` (src/internal/rotation/averageRotationsChordal.ts:40) (71 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', and src/math/algebra/averageRotationsChordal.test.ts verify `averageRotationsChordal` across cardinal and oblique axes, sign invariance, and `null` returns for empty, zero-weight, and antipodal inputs through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.conjugateAxisAngle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`conjugateAxisAngle`, `rotation/conjugateAxisAngle`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `conjugateAxisAngle` (src/math/algebra/AutoMovieGeometryQuaternion.ts:243) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`conjugateAxisAngle`, `rotation/conjugateAxisAngle`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Method: orthogonal adjoint conjugation `r_world = B * r_bone` (`conjugateAxisAngle.ts`, citing GNM) implemented via active unit-quaternion vector rotation with overflow recovery by exact power-of-two downscaling (`VECTOR_ROTATION_RESCALE = 16`, first power of two above the worst-case `1 + 4 + 8` bound). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verifies `conjugateAxisAngle` across scales `1e-3`, `1`, `1e3` and cardinal/oblique axes round-tripping with `unconjugateAxisAngle` through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.copy

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`copy`, `copy`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `copy` (src/math/algebra/AutoMovieGeometryQuaternion.ts:76) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`copy`, `copy`) was read in full. Method: quaternion components, dot product and Hamilton product by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'copies the four components and measures the half-turn cosine with a dot product' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verify non-aliasing `copy` through the public namespace; the copy always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `create` (src/math/algebra/AutoMovieGeometryQuaternion.ts:60) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `create`) was read in full. Method: quaternion components, dot product and Hamilton product by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'copies the four components and measures the half-turn cosine with a dot product' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verify `create` builds fresh four-component records through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.dot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`dot`, `dot`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `dot` (src/math/algebra/AutoMovieGeometryQuaternion.ts:89) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`dot`, `dot`) was read in full. Method: quaternion components, dot product and Hamilton product by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'copies the four components and measures the half-turn cosine with a dot product' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verify `dot` across identity and half-turn cosines through the public namespace; the dot product always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.fromAxisAngleVector

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `fromAxisAngleVector` holds 40 declarations (463 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:273 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `fromAxisAngleVector` holds 40 declarations (463 lines) and was not read in full. 8 of 40 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/rotation/fromAxisAngleVector.ts:16), `0.5` (src/internal/rotation-vector/turnOfVector.ts:24), `0x3fe921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:36), `0x413921fb` (src/internal/binary64/binary64Operations/reduceAngle.ts:42) (120 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', and src/math/algebra/averageRotationsChordal.test.ts verify `fromAxisAngleVector` across cardinal/oblique axes, small angles, and the zero-vector identity result through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.identity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`identity`, `identity`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `identity` (src/math/algebra/AutoMovieGeometryQuaternion.ts:43) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`identity`, `identity`) was read in full. Method: quaternion components, dot product and Hamilton product by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verifies `identity` returns fresh non-aliasing unit identity records through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.inverse

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `inverse` holds 46 declarations (475 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:124 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `inverse` holds 46 declarations (475 lines) and was not read in full. 2 of 46 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'normalizes and inverts scaled quaternions including extreme finite values', varies magnitudes from the least double to 2^600; a zero input gives the identity, as asserted.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`multiply`, `multiply`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `multiply` (src/math/algebra/AutoMovieGeometryQuaternion.ts:102) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`multiply`, `multiply`) was read in full. Method: quaternion components, dot product and Hamilton product by definition. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'keeps products and arcs unit, endpoints exact and products associative over seeded rotations', varies 256 seeded triples of rotations, and another case checks the axis products; the result always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.normalize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `normalize` holds 44 declarations (470 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:115 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `normalize` holds 44 declarations (470 lines) and was not read in full. 2 of 44 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79) (60 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'normalizes and inverts scaled quaternions including extreme finite values' and the 256 seeded rotations vary magnitudes and directions; a zero input gives the identity, as asserted.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareAxisAngle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareAxisAngle` holds 82 declarations (853 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:135 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareAxisAngle` holds 82 declarations (853 lines) and was not read in full. 8 of 82 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `180` (src/internal/rotation/quaternion/DEG2RAD.ts:2), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (176 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'snapshots a nonunit axis and recognizes a zero axis' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', exercise `prepareAxisAngle` across cardinal/oblique axes, snapshot isolation, and the zero-axis identity contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareSlerp

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareSlerp` holds 99 declarations (1003 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:202 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareSlerp` holds 99 declarations (1003 lines) and was not read in full. 9 of 99 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.9995` (src/internal/rotation/QUATERNION_NLERP_DOT_THRESHOLD.ts:2), `0x3fe00000` (src/internal/binary64/binary64Operations/acosBinary64.ts:39), `0x3c600000` (src/internal/binary64/binary64Operations/acosBinary64.ts:40), `0.5` (src/internal/binary64/binary64Operations/acosBinary64.ts:44) (191 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'keeps products and arcs unit, endpoints exact and products associative over seeded rotations', varies 256 seeded pairs and ratios; the result always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVector

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rotateVector`, `quaternion/rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rotateVector` (src/math/algebra/AutoMovieGeometryQuaternion.ts:148) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rotateVector`, `quaternion/rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Method: active unit-quaternion vector rotation `q (v, 0) q^-1`, with overflow recovery by exact power-of-two downscaling (`VECTOR_ROTATION_RESCALE = 16`, first power of two above the worst-case `1 + 4 + 8` intermediate bound for unit quaternion components) and subnormal remainder preservation; nonfinite inputs keep direct IEEE 754 behavior.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'writes the same geometric vector into separate and aliased storage', 'preserves NaN observations for nonfinite input and recovers a finite half turn', and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verify `rotateVector` across scales `1e-3` to `Number.MAX_VALUE`, subnormals, all axes, and nonfinite inputs through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVectorInto

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rotateVectorInto`, `quaternion/rotateVectorInto`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `writeRotatedVector`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rotateVectorInto` (src/math/algebra/AutoMovieGeometryQuaternion.ts:178) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rotateVectorInto`, `quaternion/rotateVectorInto`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `writeRotatedVector`, `create`) was read in full. Method: caller-owned output rotation (`rotateVectorInto.ts`, citing ozz-animation) sharing `readRotatedVector` and `VECTOR_ROTATION_RESCALE = 16` overflow recovery bit-identically with `rotateVector`, safe when `out === v`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'writes the same geometric vector into separate and aliased storage' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verify `rotateVectorInto` across scales, extremes, separate and aliased outputs through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.rotateVectorY

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`rotateVectorY`, `quaternion/rotateVectorY`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `readRotatedY`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `rotateVectorY` (src/math/algebra/AutoMovieGeometryQuaternion.ts:187) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`rotateVectorY`, `quaternion/rotateVectorY`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `readRotatedY`, `create`) was read in full. Method: Y-component projection of active unit-quaternion vector rotation, falling back to `readRotatedVector` with `VECTOR_ROTATION_RESCALE = 16` overflow recovery when the direct Y component is nonfinite.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'writes the same geometric vector into separate and aliased storage' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verify `rotateVectorY` matches `rotateVector(...).y` across scales, axes, and overflowing extremes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.unconjugateAxisAngle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `unconjugateAxisAngle` holds 52 declarations (637 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryQuaternion.ts:258 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `unconjugateAxisAngle` holds 52 declarations (637 lines) and was not read in full. 4 of 52 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79) (62 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', and src/math/algebra/averageRotationsChordal.test.ts verify `unconjugateAxisAngle` inverts `conjugateAxisAngle` across scales `1e-3`, `1`, `1e3` and cardinal/oblique axes through the public namespace.

- satisfied: true

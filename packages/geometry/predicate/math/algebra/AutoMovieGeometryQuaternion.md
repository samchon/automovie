# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`angle`, `readQuaternionAngle`, `readNormalizedQuaternionScalars`, `relativeQuaternionAngle`, `quaternionNormalizationDivisor`, `atan2Binary64`, `hypotBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`angle`, `readQuaternionAngle`, `relativeQuaternionAngle`, `atan2Binary64`, `hypotBinary64`) was read in full. Method: geodesic angle `2 atan2(|vec(a^-1 b)|, |w(a^-1 b)|)` via V8/fdlibm `atan2Binary64` and scaled `hypotBinary64` with binary64 norm-scale guards (`2^-1000`, `2^1000`, `2^-511`, `2^510`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verifies `angle` at `0`, `pi/2`, and `pi` across cardinal and oblique axes through the public namespace; the angle always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.angleAfterNormalize

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`angleAfterNormalize`, `readQuaternionAngleAfterNormalization`, `readNormalizedQuaternion`, `readNormalizedInverseAngle`, `readNormalizedQuaternionScalars`, `relativeQuaternionAngle`, `atan2Binary64`, `hypotBinary64`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`angleAfterNormalize` and quaternion/binary64 helpers) was read in full. Method: separate first normalization followed by `2 atan2(|vec(a^-1 b)|, |w(a^-1 b)|)` via V8/fdlibm `atan2Binary64` and scaled `hypotBinary64`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', verifies `angleAfterNormalize` on non-unit scaled quaternions across cardinal and oblique axes through the public namespace; the angle always exists.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.averageRotationsChordal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`averageRotationsChordal`, `nearestRotation`, `jacobiSymmetric3`, `readBasisQuaternion`, `normalize`, `hypotBinary64`, `weldDistance`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`averageRotationsChordal`, `nearestRotation`, `jacobiSymmetric3`, `readBasisQuaternion`) was read in full. Method: Moakher (2002) chordal L2 mean on SO(3) (`@reference` GNM) solved via 3x3 cyclic Jacobi eigendecomposition of `M^T M` (`@reference` Golub & Van Loan §8.5.2; 50-sweep cap, `1e-15` relative off-diagonal tolerance), enforcing `det(U)=det(V)=+1` and returning `null` when total weight `<= 0` or `s_1 + detSign * s_2 <= apart * s_0` (`weldDistance(1) = 1e-12`).

- satisfied: true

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

The call closure (`fromAxisAngleVector`, `turnOfVector`, `sinBinary64`, `cosBinary64`, `reduceAngle`, `reduceGreatAngle`, `sineNearZero`, `cosineNearZero`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fromAxisAngleVector`, `turnOfVector`, `sinBinary64`, `cosBinary64`) was read in full. Method: SO(3) exponential map `(sin(|r|/2)/|r| * r, cos(|r|/2))` with limit `0.5` at `|r| = 0` (`@reference` GNM / mink; V8/fdlibm `sinBinary64`, `cosBinary64`). No tolerance or iteration limit.

- satisfied: true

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

The call closure (`inverse`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `ORDINARY_QUATERNION_SQUARED_MIN`, `ORDINARY_QUATERNION_SQUARED_MAX`, `powBinary64`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverse`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`) was read in full. Method: normalized quaternion conjugate `(-x, -y, -z, w) / |q|` with binary64 squared-norm guards (`2^-1000`, `2^1000`, `2^-511`, `2^510`), yielding identity on zero norm. No tolerance or iteration limit.

- satisfied: true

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

The call closure (`normalize`, `readNormalizedQuaternion`, `quaternionNormalizationDivisor`, `powBinary64`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normalize`, `readNormalizedQuaternion`, `quaternionNormalizationDivisor`) was read in full. Method: unit scaling with max-component prescaling outside `[2^-511, 2^510]`, returning identity on zero length. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'normalizes and inverts scaled quaternions including extreme finite values' and the 256 seeded rotations vary magnitudes and directions; a zero input gives the identity, as asserted.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareAxisAngle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareAxisAngle`, `quaternionNormalizationDivisor`, `turnAboutScaledAxis`, `identity`, `sinBinary64`, `cosBinary64`, `powBinary64`, `DEG2RAD`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareAxisAngle`, `turnAboutScaledAxis`, `sinBinary64`, `cosBinary64`) was read in full. Method: right-handed axis-angle quaternion `(u sin(theta/2), cos(theta/2))` with prescaled axis norm (`2^-511`, `2^510`) and V8/fdlibm `sinBinary64`/`cosBinary64`; zero axis returns identity. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'snapshots a nonunit axis and recognizes a zero axis' and 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', exercise `prepareAxisAngle` across cardinal/oblique axes, snapshot isolation, and the zero-axis identity contract through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryQuaternion.ts#AutoMovieGeometryQuaternion.prepareSlerp

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSlerp`, `QUATERNION_NLERP_DOT_THRESHOLD`, `acosBinary64`, `sinBinary64`, `readNormalizedQuaternionScalars`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSlerp`, `acosBinary64`, `sinBinary64`, `readNormalizedQuaternionScalars`) was read in full. Method: Shoemake shortest-arc spherical linear interpolation via V8/fdlibm `acosBinary64`/`sinBinary64` with normalized linear fallback above `QUATERNION_NLERP_DOT_THRESHOLD = 0.9995` and unit renormalization. No iteration limit.

- satisfied: true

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

The call closure (`unconjugateAxisAngle`, `inverse`, `rotateVector`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `VECTOR_ROTATION_RESCALE`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`unconjugateAxisAngle`, `inverse`, `rotateVector`) was read in full. Method: inverse Lie-algebra frame conjugation `Ad_{B^T}(r) = B^-1 r B` (`@reference` GNM) via normalized quaternion inverse and scaled rotation (`VECTOR_ROTATION_RESCALE = 16`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryQuaternion.test.ts, 'honors quaternion laws across unrelated axes, scales, and degenerate inputs', and src/math/algebra/averageRotationsChordal.test.ts verify `unconjugateAxisAngle` inverts `conjugateAxisAngle` across scales `1e-3`, `1`, `1e3` and cardinal/oblique axes through the public namespace.

- satisfied: true

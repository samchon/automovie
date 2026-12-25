# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.blend

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`blend`, `rigidTransform/blend`, `hypotBinary64`, `powerOfTwo`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `blend` (src/math/algebra/AutoMovieGeometryRigidTransform.ts:163) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`blend`, `rigidTransform/blend`, `hypotBinary64`, `powerOfTwo`) was read in full. Method: dual quaternion linear blending (DLB, Kavan et al., ACM TOG 27(4), 2008, cited on `rigidTransform/blend.ts`), aligning hemispheres to the heaviest frame and normalizing with LAPACK/fdlibm scaled `hypotBinary64`. All constants above 3 live in `hypotBinary64.ts` and `powerOfTwo.ts` from IEEE 754 binary64 exponent bounds.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'blends frames as a skin blends its joints' and 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verify `blend` across scales `1e-3`, `1`, `1e3`, antipodal sign flips, screw midpoints, and fixed-pivot turns through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.bone

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bone`, `bone`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bone` (src/math/algebra/AutoMovieGeometryRigidTransform.ts:178) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bone`, `bone`) was read in full. Method: a read of the record's two fields. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `bone` returns the bone's own `worldPosition` and `worldRotation` records across scales and axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.composeRootPivot

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`composeRootPivot`, `multiply`, `normalize`, `rotateVector`, `readNormalizedQuaternion`, `quaternionNormalizationDivisor`, `powBinary64`, `VECTOR_ROTATION_RESCALE`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`composeRootPivot`, `multiply`, `normalize`, `rotateVector`) was read in full. Method: left rigid composition about a bind-pose pivot `R' = R_ext R_0`, `t' = R_ext (t_0 + j_0) - j_0 + t_ext` (`@reference` GNM) with scaled quaternion normalization and `VECTOR_ROTATION_RESCALE = 16`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', and src/math/algebra/composeRootPivot.test.ts verify `composeRootPivot` across scales `1e-3`, `1`, `1e3`, distinct axes, and nonzero bind pivots through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.inverse

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverse`, `Quaternion.inverse`, `Quaternion.normalize`, `Quaternion.rotateVector`, `Vector3.scale`, `readNormalizedQuaternion`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverse` and quaternion/vector helpers) was read in full. Method: SE(3) rigid inverse `(R^-1, -R^-1 t)` (`@reference` Drake `RigidTransform::inverse`) with scaled unit quaternion normalization (`2^-511`, `2^510`, `2^-1000`, `2^1000`) and `VECTOR_ROTATION_RESCALE = 16`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareCompose(world)(inverse(world))` recovers identity across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareCompose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareCompose`, `Vector3.add`, `Quaternion.rotateVector`, `Quaternion.multiply`, `Quaternion.normalize`, `readNormalizedQuaternion`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareCompose` and quaternion/vector helpers) was read in full. Method: SE(3) rigid product `(p_a + R_a p_b, normalize(R_a R_b))` (`@reference` Drake `RigidTransform::operator*`) with scaled unit normalization and `VECTOR_ROTATION_RESCALE = 16`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareCompose` with `prepareRelative`, `prepareParent`, and `inverse` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareDirection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareDirection`, `rigidTransform/prepareDirection`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareDirection` (src/math/algebra/AutoMovieGeometryRigidTransform.ts:117) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareDirection`, `rigidTransform/prepareDirection`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Method: active unit-quaternion rotation of a direction without translation, using `readRotatedVector` and `VECTOR_ROTATION_RESCALE = 16` overflow recovery. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'reads live translation for points and leaves directions translation-free' and 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verify `prepareDirection` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalDirection

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareLocalDirection`, `Quaternion.inverse`, `Quaternion.rotateVector`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareLocalDirection` and quaternion helpers) was read in full. Method: rotates a world direction by the frame's inverse unit quaternion `R^-1 v` (`VECTOR_ROTATION_RESCALE = 16`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareLocalDirection` inverts `prepareDirection` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalPoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareLocalPoint`, `Quaternion.inverse`, `Quaternion.rotateVector`, `Vector3.subtract`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareLocalPoint` and quaternion/vector helpers) was read in full. Method: inverse rigid point transform `R^-1 (p - t)` (`VECTOR_ROTATION_RESCALE = 16`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareLocalPoint` inverts `preparePoint` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareParent

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareParent`, `Quaternion.inverse`, `Quaternion.multiply`, `Quaternion.normalize`, `Quaternion.rotateVector`, `Vector3.subtract`, `readNormalizedQuaternion`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareParent` and quaternion/vector helpers) was read in full. Method: solves `parent . local = world` as `world . local^-1` (`@reference` Drake) with scaled unit normalization and `VECTOR_ROTATION_RESCALE = 16`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareParent(child)(world)` recovers `parent` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.preparePoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`preparePoint`, `rigidTransform/preparePoint`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `preparePoint` (src/math/algebra/AutoMovieGeometryRigidTransform.ts:89) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`preparePoint`, `rigidTransform/preparePoint`, `rotateVector`, `readRotatedVector`, `recoverVectorRotation`, `VECTOR_ROTATION_RESCALE`, `create`) was read in full. Method: rigid point placement `position + R * p` (`rigidTransform/preparePoint.ts`, citing Drake), rotating via `readRotatedVector` with `VECTOR_ROTATION_RESCALE = 16` overflow recovery. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'reads live translation for points and leaves directions translation-free' and 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verify `preparePoint` across scales `1e-3`, `1`, `1e3`, live frame position reads, and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareRelative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareRelative`, `Quaternion.inverse`, `Quaternion.multiply`, `Quaternion.normalize`, `Quaternion.rotateVector`, `Vector3.subtract`, `readNormalizedQuaternion`, `readNormalizedQuaternionScalars`, `quaternionNormalizationDivisor`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareRelative` and quaternion/vector helpers) was read in full. Method: relative rigid transform `parent^-1 . world` (`@reference` Drake) with scaled unit normalization and `VECTOR_ROTATION_RESCALE = 16`. No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareRelative(parent)(world)` recovers `child` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

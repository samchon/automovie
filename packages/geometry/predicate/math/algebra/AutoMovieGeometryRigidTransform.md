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

Unproven. The call closure of `composeRootPivot` holds 51 declarations (673 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:198 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `composeRootPivot` holds 51 declarations (673 lines) and was not read in full. 4 of 51 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6), `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', and src/math/algebra/composeRootPivot.test.ts verify `composeRootPivot` across scales `1e-3`, `1`, `1e3`, distinct axes, and nonzero bind pivots through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.inverse

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `inverse` holds 59 declarations (760 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:46 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `inverse` holds 59 declarations (760 lines) and was not read in full. 4 of 59 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (62 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareCompose(world)(inverse(world))` recovers identity across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareCompose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareCompose` holds 56 declarations (721 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:60 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareCompose` holds 56 declarations (721 lines) and was not read in full. 4 of 56 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6), `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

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

Unproven. The call closure of `prepareLocalDirection` holds 54 declarations (665 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:131 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareLocalDirection` holds 54 declarations (665 lines) and was not read in full. 3 of 54 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (62 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareLocalDirection` inverts `prepareDirection` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareLocalPoint

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareLocalPoint` holds 56 declarations (691 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:103 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareLocalPoint` holds 56 declarations (691 lines) and was not read in full. 3 of 56 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (62 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareLocalPoint` inverts `preparePoint` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

# src/math/algebra/AutoMovieGeometryRigidTransform.ts#AutoMovieGeometryRigidTransform.prepareParent

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepareParent` holds 61 declarations (813 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:147 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareParent` holds 61 declarations (813 lines) and was not read in full. 4 of 61 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (62 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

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

Unproven. The call closure of `prepareRelative` holds 61 declarations (807 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryRigidTransform.ts:75 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepareRelative` holds 61 declarations (807 lines) and was not read in full. 4 of 61 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/rotation/ORDINARY_QUATERNION_SQUARED_MIN.ts:6), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72), `0x7fffffff` (src/internal/binary64/binary64Operations/powBinary64.ts:79), `0x7ff00000` (src/internal/binary64/binary64Operations/powBinary64.ts:87) (62 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/math/algebra/AutoMovieGeometryRigidTransform.test.ts, 'preserves rigid-frame group, point/direction, blend, bone, and root-pivot laws across scales and axes', verifies `prepareRelative(parent)(world)` recovers `child` across scales `1e-3`, `1`, `1e3` and all 3 axes through the public namespace.

- satisfied: true

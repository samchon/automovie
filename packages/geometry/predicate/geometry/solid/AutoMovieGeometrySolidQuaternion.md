# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.fromAxisAngle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `fromAxisAngle` holds 82 declarations (846 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:26 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `fromAxisAngle` holds 82 declarations (846 lines) and was not read in full. 8 of 82 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `180` (src/internal/rotation/quaternion/DEG2RAD.ts:2), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (176 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 4 test file(s) name `fromAxisAngle` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts, packages/human/src/internal/skin-rig/deriveHumanJawRig.test.ts, packages/human/src/internal/skin-rig/deriveHumanJawSlides.test.ts and 1 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:26 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.multiply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`multiply`, `multiply`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `multiply` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`multiply`, `multiply`) was read in full. Method: the Hamilton product. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 3 test file(s) name `multiply` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts, packages/human/src/internal/skin-rig/deriveHumanJawRig.test.ts, packages/human/src/internal/skin-rig/deriveHumanTongueRig.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:41 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts#AutoMovieGeometrySolidQuaternion.rotate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `rotate` holds 5 declarations (146 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:59 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `rotate` holds 5 declarations (146 lines) and was not read in full. 1 of 5 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 4 test file(s) name `rotate` (src/geometry/solid/AutoMovieGeometrySolidQuaternion.test.ts, packages/human/src/internal/skin-rig/deriveHumanJawRig.test.ts, packages/human/src/internal/skin-rig/deriveHumanJawSlides.test.ts and 1 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidQuaternion.ts:59 and name it here.

- satisfied: false

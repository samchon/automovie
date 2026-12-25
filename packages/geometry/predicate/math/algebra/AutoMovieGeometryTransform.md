# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.axis

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `axis` holds 7 declarations (159 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryTransform.ts:64 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `axis` holds 7 declarations (159 lines) and was not read in full. 1 of 7 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 8 test file(s) name `axis` (packages/archetypes/src/executable/cases/atmModels.test.ts, packages/archetypes/src/executable/cases/passengerVehicleModels.test.ts, packages/archetypes/src/executable/cases/roadVehicleModels.test.ts and 5 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryTransform.ts:64 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.compose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `compose` holds 58 declarations (757 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryTransform.ts:77 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `compose` holds 58 declarations (757 lines) and was not read in full. 5 of 58 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `16` (src/internal/rotation/VECTOR_ROTATION_RESCALE.ts:6), `511` (src/internal/rotation/quaternionNormalizationDivisor.ts:4), `510` (src/internal/rotation/quaternionNormalizationDivisor.ts:3), `4` (src/internal/binary64/binary64Operations/powBinary64.ts:72) (61 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `compose` (packages/archetypes/src/executable/cases/equidBones.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryTransform.ts:77 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.facing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `facing` holds 67 declarations (837 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryTransform.ts:55 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `facing` holds 67 declarations (837 lines) and was not read in full. 5 of 67 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/rotation/readBasisQuaternion.ts:40), `511` (src/internal/vectors/vector3/extremeScale.ts:4), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (64 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `facing` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/rigid-transforms/transform/facing.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryTransform.ts:55 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.identity

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`identity`, `identity`, `of`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `identity` (src/math/algebra/AutoMovieGeometryTransform.ts:27) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`identity`, `identity`, `of`) was read in full. Method: record assembly with identity rotation and unit scale defaults. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `identity` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/family/placedExtent.test.ts, src/internal/model-form/exposedFaces.test.ts, src/internal/model-lines/prepareLines.test.ts and 9 more). Repair: add a test of src/math/algebra/AutoMovieGeometryTransform.ts:27 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryTransform.ts#AutoMovieGeometryTransform.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `of`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `of` (src/math/algebra/AutoMovieGeometryTransform.ts:38) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `of`) was read in full. Method: record assembly with identity rotation and unit scale defaults. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `of` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/model-runtime/floorContact.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryTransform.ts:38 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

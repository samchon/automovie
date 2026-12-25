# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.apply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `apply` holds 4 declarations (70 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMatrix3.ts:76 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `apply` holds 4 declarations (70 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/matrix/matrix3/apply.ts:14). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 3 test file(s) name `apply` (packages/recovery/src/internal/camera-estimation/createRecoveryCameraScene.test.ts, packages/recovery/src/internal/camera-scene/completeRecoverySceneCheckpoint.test.ts, packages/recovery/src/internal/operation-results/readRecoverySolverRefusal.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryMatrix3.ts:76 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.determinantOfRows

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`determinantOfRows`, `determinantOfRows`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `determinantOfRows` (src/math/algebra/AutoMovieGeometryMatrix3.ts:28) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`determinantOfRows`, `determinantOfRows`) was read in full. Method: cofactor expansion, cross-product matrix or transpose by definition; a wrong length throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `determinantOfRows` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/matrix/matrix3/determinantOfRows.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMatrix3.ts:28 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.multiply

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `multiply` holds 4 declarations (72 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/math/algebra/AutoMovieGeometryMatrix3.ts:52 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `multiply` holds 4 declarations (72 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `9` (src/internal/matrix/matrix3/multiply.ts:14). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `multiply` (packages/recovery/src/internal/camera-estimation/createRecoveryCameraScene.test.ts, packages/recovery/src/internal/camera-scene/completeRecoverySceneCheckpoint.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryMatrix3.ts:52 and name it here.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.skew

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`skew`, `skew`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `skew` (src/math/algebra/AutoMovieGeometryMatrix3.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`skew`, `skew`) was read in full. Method: cofactor expansion, cross-product matrix or transpose by definition; a wrong length throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `skew` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/matrix/matrix3/skew.test.ts). Repair: add a test of src/math/algebra/AutoMovieGeometryMatrix3.ts:41 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/math/algebra/AutoMovieGeometryMatrix3.ts#AutoMovieGeometryMatrix3.transpose

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transpose`, `transpose`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `transpose` (src/math/algebra/AutoMovieGeometryMatrix3.ts:65) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transpose`, `transpose`) was read in full. Method: cofactor expansion, cross-product matrix or transpose by definition; a wrong length throws. Its numerals above 3 are those of that definition: `9` (src/internal/matrix/matrix3/transpose.ts:7), `6` (src/internal/matrix/matrix3/transpose.ts:12), `4` (src/internal/matrix/matrix3/transpose.ts:14), `7` (src/internal/matrix/matrix3/transpose.ts:15), `5` (src/internal/matrix/matrix3/transpose.ts:17).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `transpose` (packages/recovery/src/internal/camera-estimation/createRecoveryCameraScene.test.ts, packages/recovery/src/internal/camera-scene/completeRecoverySceneCheckpoint.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/math/algebra/AutoMovieGeometryMatrix3.ts:65 and name it here.

- satisfied: false

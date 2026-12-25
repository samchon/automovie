# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 70 declarations (1225 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewJointedPath.ts:29 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 70 declarations (1225 lines) and was not read in full. 9 of 70 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-frame/engineViewJointedPath/create.ts:265), `30` (src/internal/unit-step/smootherstepRate.ts:3), `60` (src/internal/unit-step/smootherstepAcceleration.ts:3), `8` (src/internal/surface-frame/engineViewJointedPath/PANELS.ts:4) (135 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineViewJointedPath/create.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewJointedPath.ts:29 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.integrate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `integrate` holds 54 declarations (614 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewJointedPath.ts:39 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `integrate` holds 54 declarations (614 lines) and was not read in full. 8 of 54 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/surface-frame/engineViewJointedPath/PANELS.ts:4), `0.9739065285171717` (src/internal/surface-frame/engineViewJointedPath/GAUSS.ts:5), `0.0666713443086881` (src/internal/surface-frame/engineViewJointedPath/GAUSS.ts:5), `0.8650633666889845` (src/internal/surface-frame/engineViewJointedPath/GAUSS.ts:6) (135 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `integrate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineViewJointedPath/integrate.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewJointedPath.ts:39 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewJointedPath.ts#AutoMovieGeometryViewJointedPath.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `prepare` holds 87 declarations (1048 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewJointedPath.ts:18 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `prepare` holds 87 declarations (1048 lines) and was not read in full. 11 of 87 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-9` (src/internal/surface-frame/engineViewJointedPath/prepare.ts:56), `4` (src/internal/binary64/binary64Operations/atan2Binary64.ts:46), `20` (src/internal/binary64/binary64Operations/atan2Binary64.ts:50), `60` (src/internal/binary64/binary64Operations/atan2Binary64.ts:52) (166 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `prepare` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineViewJointedPath/create.test.ts, src/internal/surface-frame/engineViewJointedPath/prepare.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewJointedPath.ts:18 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

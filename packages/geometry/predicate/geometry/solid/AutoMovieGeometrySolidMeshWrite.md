# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.emit

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `emit` holds 20 declarations (224 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:43 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `emit` holds 20 declarations (224 lines) and was not read in full. 1 of 20 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `emit` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:43 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.facing

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `facing` holds 14 declarations (161 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:61 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `facing` holds 14 declarations (161 lines) and was not read in full. 1 of 14 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `facing` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshWriteFacing.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:61 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.normal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `normal` holds 8 declarations (87 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:53 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `normal` holds 8 declarations (87 lines) and was not read in full. 0 of 8 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `normal` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:53 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.outward

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `outward` holds 4 declarations (66 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:70 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `outward` holds 4 declarations (66 lines) and was not read in full. 0 of 4 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `outward` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshWriteOutward.test.ts, src/internal/solid-trace/solidTraceD1Parity.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:70 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.owner

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`owner`, `solidMeshWriteOwner`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `owner` (src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:21) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`owner`, `solidMeshWriteOwner`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Method: appending to the mesh arrays, one owner per surface name. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `owner` (src/internal/solid-trace/solidTraceD1Parity.test.ts, src/internal/surface-frame/engineLoftJet/sampler1.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:21 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts#AutoMovieGeometrySolidMeshWrite.vertex

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`vertex`, `solidMeshWriteVertex`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `vertex` (src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:29) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`vertex`, `solidMeshWriteVertex`) was read in full. Method: appending to the mesh arrays, one owner per surface name. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `vertex` (src/internal/solid-trace/solidTraceD1Parity.test.ts, src/internal/surface-frame/engineLoftJet/sampler1.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidMeshWrite.ts:29 and name it here.

- satisfied: false

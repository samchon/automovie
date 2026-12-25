# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.bridge

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `bridge` holds 31 declarations (420 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:55 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `bridge` holds 31 declarations (420 lines) and was not read in full. 1 of 31 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `bridge` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshTessellateBridge.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:55 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.close

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `close` holds 20 declarations (234 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:45 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `close` holds 20 declarations (234 lines) and was not read in full. 1 of 20 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `close` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshTessellateClose.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:45 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.point

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`point`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `point` (src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:28) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`point`, `solidMeshTessellatePoint`, `solidSurfacePoint`) was read in full. Method: the surface's own point reader, else its jet; a refused sample stays refused. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `point` (src/internal/solid-mesh/solidMeshWriteOwner.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:28 and name it here.

- satisfied: false

# src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts#AutoMovieGeometrySolidMeshTessellate.seam

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `seam` holds 26 declarations (473 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:37 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `seam` holds 26 declarations (473 lines) and was not read in full. 1 of 26 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `seam` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/solid-mesh/solidMeshTessellateSeam.test.ts). Repair: add a test of src/geometry/solid/AutoMovieGeometrySolidMeshTessellate.ts:37 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

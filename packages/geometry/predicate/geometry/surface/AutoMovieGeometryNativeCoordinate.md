# src/geometry/surface/AutoMovieGeometryNativeCoordinate.ts#AutoMovieGeometryNativeCoordinate.locate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `locate` holds 161 declarations (2712 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryNativeCoordinate.ts:27 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `locate` holds 161 declarations (2712 lines) and was not read in full. 14 of 161 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/native-coordinate/locateNativeCoordinate.ts:88), `32` (src/internal/native-coordinate/locateNativeCoordinate.ts:93), `4` (src/internal/loft/engineLoftSectionNative/controls0.ts:39), `9` (src/internal/conic/engineViewChain/of.ts:54) (237 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `locate` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/native-coordinate/locateNativeCoordinate.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryNativeCoordinate.ts:27 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

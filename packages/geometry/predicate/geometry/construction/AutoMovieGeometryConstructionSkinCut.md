# src/geometry/construction/AutoMovieGeometryConstructionSkinCut.ts#AutoMovieGeometryConstructionSkinCut.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 88 declarations (1671 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSkinCut.ts:41 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 88 declarations (1671 lines) and was not read in full. 4 of 88 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/construction-skin/prepareConstructionSkinCut.ts:37), `200` (src/internal/construction-skin/prepareConstructionSkinCut.ts:295), `24` (src/internal/construction-skin/prepareConstructionSkinCut.ts:338), `4` (src/internal/construction-skin/prepareConstructionSkinCut.ts:345) (87 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/construction-skin/createConstructionSkinCut.test.ts). Repair: add a test of src/geometry/construction/AutoMovieGeometryConstructionSkinCut.ts:41 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionProfileGrid.ts#AutoMovieGeometryConstructionProfileGrid.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 19 declarations (491 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionProfileGrid.ts:35 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 19 declarations (491 lines) and was not read in full. 1 of 19 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/construction-profile/createConstructionProfileGridGrid.ts:29), `0.25` (src/internal/construction-profile/createConstructionProfileGridGrid.ts:68), `0.5` (src/internal/construction-profile/createConstructionProfileGridGrid.ts:68), `0.75` (src/internal/construction-profile/createConstructionProfileGridGrid.ts:68) (15 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstructionProfileGrid.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionProfileGrid.ts:35 and name it here.

- satisfied: false

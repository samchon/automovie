# src/geometry/construction/AutoMovieGeometryConstructionSeeds.ts#AutoMovieGeometryConstructionSeeds.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 46 declarations (1226 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionSeeds.ts:52 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 46 declarations (1226 lines) and was not read in full. 3 of 46 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/solid-construction/createConstructionSeeds.ts:92), `1000` (src/internal/solid-construction/CONSTRUCTION_VIEWS_SCALE.ts:1), `16` (src/internal/solid-construction/CONSTRUCTION_SEEDS_GRID.ts:1), `32` (src/internal/solid-construction/CONSTRUCTION_SEEDS_GRID.ts:1) (18 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstruction.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionSeeds.ts:52 and name it here.

- satisfied: false

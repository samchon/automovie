# src/space/AutoMovieGeometryRest.ts#AutoMovieGeometryRest.settle

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `settle` holds 169 declarations (2144 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/space/AutoMovieGeometryRest.ts:57 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `settle` holds 169 declarations (2144 lines) and was not read in full. 18 of 169 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/solid-rest/settleSolids.ts:59), `4` (src/internal/solid-rest/settleSolids.ts:59), `180` (src/internal/solid-rest/settleSolids.ts:92), `8` (src/internal/model-runtime/modelSolidCore.ts:38) (219 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `settle` (src/space/AutoMovieGeometryRest.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/space/AutoMovieGeometryRest.ts:57 and name it here.

- satisfied: false

# src/geometry/construction/AutoMovieGeometryConstructionProfile.ts#AutoMovieGeometryConstructionProfile.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `create` holds 28 declarations (1064 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/construction/AutoMovieGeometryConstructionProfile.ts:34 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 28 declarations (1064 lines) and was not read in full. 2 of 28 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/construction-profile/createConstructionProfile.ts:34), `6` (src/internal/view-loft-inputs/loftWorldJet.ts:38), `32` (src/internal/construction-profile/createConstructionProfileGridSame.ts:15), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4) (10 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstructionProfileGrid.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/construction/AutoMovieGeometryConstructionProfile.ts:34 and name it here.

- satisfied: false

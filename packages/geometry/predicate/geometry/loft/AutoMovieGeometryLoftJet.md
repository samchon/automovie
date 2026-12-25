# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `at` holds 488 declarations (11062 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `at` holds 488 declarations (11062 lines) and was not read in full. 21 of 488 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-frame/engineLoftJet/stationOf.ts:182), `5` (src/internal/surface-frame/engineLoftJet/stationOf.ts:182), `6` (src/internal/surface-frame/engineLoftJet/stationOf.ts:185), `7` (src/internal/surface-frame/engineLoftJet/stationOf.ts:185) (288 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `at` (src/geometry/loft/AutoMovieGeometryLoftJet.test.ts, src/internal/solid-join/solidChainSurface.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftJet.ts:52 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.carries

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `carries` holds 11 declarations (162 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftJet.ts:41 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `carries` holds 11 declarations (162 lines) and was not read in full. 1 of 11 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `carries` (src/geometry/loft/AutoMovieGeometryLoftJet.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftJet.ts:41 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.normal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `normal` holds 11 declarations (110 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/loft/AutoMovieGeometryLoftJet.ts:64 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `normal` holds 11 declarations (110 lines) and was not read in full. 1 of 11 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1e-12` (src/internal/surface-frame/engineLoftJet/normal.ts:18), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (8 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `normal` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineLoftJet/normal.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftJet.ts:64 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

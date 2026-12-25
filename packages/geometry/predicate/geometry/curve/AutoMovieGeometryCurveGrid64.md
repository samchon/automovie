# src/geometry/curve/AutoMovieGeometryCurveGrid64.ts#AutoMovieGeometryCurveGrid64.tessellate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `tessellate` holds 59 declarations (1570 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/curve/AutoMovieGeometryCurveGrid64.ts:12 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `tessellate` holds 59 declarations (1570 lines) and was not read in full. 3 of 59 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/curve/engineCurveGrid64/tessellate.ts:47), `5` (src/internal/curve/engineCurveGrid64/tessellate.ts:156), `0.001` (src/internal/curve/engineCurveGrid64/tessellate.ts:361), `500000` (src/internal/curve/engineCurveGrid64/tessellate.ts:447) (12 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `tessellate` (src/geometry/curve/AutoMovieGeometryCurve.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/curve/AutoMovieGeometryCurveGrid64.ts:12 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.closest

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `closest` holds 24 declarations (257 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryContourSlit64.ts:23 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `closest` holds 24 declarations (257 lines) and was not read in full. 2 of 24 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `closest` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineContourSlit64/closest.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryContourSlit64.ts:23 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryContourSlit64.ts#AutoMovieGeometryContourSlit64.join

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `join` holds 27 declarations (390 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryContourSlit64.ts:9 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `join` holds 27 declarations (390 lines) and was not read in full. 2 of 27 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6), `4` (src/internal/binary64/binary64Operations/powerOfTwo.ts:9) (7 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `join` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineContourSlit64/join.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryContourSlit64.ts:9 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

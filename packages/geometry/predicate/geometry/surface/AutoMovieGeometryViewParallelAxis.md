# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `create` holds 131 declarations (2180 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 131 declarations (2180 lines) and was not read in full. 8 of 131 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `64` (src/internal/surface-frame/engineViewParallelAxis/create.ts:30), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5), `600` (src/internal/binary64/binary64Operations/hypotBinary64.ts:6) (90 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineViewParallelAxis/create.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts:18 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.from

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `from` holds 135 declarations (2308 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `from` holds 135 declarations (2308 lines) and was not read in full. 8 of 135 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `1000` (src/internal/surface-frame/engineViewParallelAxis/from.ts:23), `64` (src/internal/surface-frame/engineViewParallelAxis/create.ts:30), `450` (src/internal/binary64/binary64Operations/hypotBinary64.ts:4), `500` (src/internal/binary64/binary64Operations/hypotBinary64.ts:5) (91 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `from` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/surface-frame/engineViewParallelAxis/from.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts:30 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.source

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Unproven. The call closure of `source` holds 5 declarations (125 lines) and was not read in full. A scan by folder, name and message found no building, plant, garment, service, vessel, tread or body declaration, which does not prove its constants and branches free of subject knowledge. Repair: read the closure from src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts:40 and record the finding.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `source` holds 5 declarations (125 lines) and was not read in full. 0 of 5 declarations carry a citation-like comment. No numeral above 3 was found. The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `source` through the public namespace. No test names it or the declaration it forwards to directly. Repair: add a test of src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts:40 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

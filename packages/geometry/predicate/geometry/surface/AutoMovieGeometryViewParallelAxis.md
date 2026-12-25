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

The call closure (`source`, `copy`, `AutoMovieGeometryViewOutline.scale`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `source` (src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts:40) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`source`, `copy`, `AutoMovieGeometryViewOutline.scale`) was read in full. Method: defensive deep copy of a parallel axis declaration (`source.ts`, `copy.ts`) scaling by `1`, returning `null` when `axis.parallel === undefined`. Holds no constants above 1 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts, 'builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales', calls `source` through the public namespace, verifying defensive copy isolation and `null` when `parallel` is absent.

- satisfied: true

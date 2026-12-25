# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `at` holds 86 declarations (1139 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `at` holds 86 declarations (1139 lines) and was not read in full. 5 of 86 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/curve/engineViewHermite/derivative.ts:20), `5` (src/internal/curve/engineViewHermite/derivative.ts:20), `6` (src/internal/curve/engineViewHermite/derivative.ts:22), `12` (src/internal/curve/engineViewHermite/derivative.ts:22) (79 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `at` (src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts:23 and name it here.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts#AutoMovieGeometryViewOutlineRead.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `value` holds 35 declarations (444 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `value` holds 35 declarations (444 lines) and was not read in full. 3 of 35 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `0x3e400000` (src/internal/binary64/binary64Operations/asinBinary64.ts:40), `0x3fe00000` (src/internal/binary64/binary64Operations/asinBinary64.ts:41), `0.5` (src/internal/binary64/binary64Operations/asinBinary64.ts:43) (21 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `value` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewOutlineRead/value.test.ts). Repair: add a test of src/geometry/surface/AutoMovieGeometryViewOutlineRead.ts:12 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryViewCurves.ts#AutoMovieGeometryViewCurves.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `at` holds 88 declarations (1185 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `at` holds 88 declarations (1185 lines) and was not read in full. 5 of 88 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/curve/engineViewHermite/derivative.ts:20), `5` (src/internal/curve/engineViewHermite/derivative.ts:20), `6` (src/internal/curve/engineViewHermite/derivative.ts:22), `12` (src/internal/curve/engineViewHermite/derivative.ts:22) (79 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `at` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewCurves/at.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryViewCurves.ts:36 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/curve/AutoMovieGeometryViewCurves.ts#AutoMovieGeometryViewCurves.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `create` holds 86 declarations (1294 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 86 declarations (1294 lines) and was not read in full. 6 of 86 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `6` (src/internal/curve/engineViewHermite/create.ts:52), `5` (src/internal/curve/engineViewHermite/create.ts:75), `20` (src/internal/curve/engineViewHermite/create.ts:76) (83 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/curve/engineViewCurves/create.test.ts). Repair: add a test of src/geometry/curve/AutoMovieGeometryViewCurves.ts:26 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

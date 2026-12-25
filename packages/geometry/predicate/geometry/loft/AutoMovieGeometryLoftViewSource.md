# src/geometry/loft/AutoMovieGeometryLoftViewSource.ts#AutoMovieGeometryLoftViewSource.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `create` holds 90 declarations (1594 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 90 declarations (1594 lines) and was not read in full. 6 of 90 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/loft/engineLoftViewSource/create.ts:155), `5e-3` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), `6` (src/internal/curve/engineViewHermite/create.ts:52), `5` (src/internal/curve/engineViewHermite/create.ts:75) (83 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `create` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftViewSource/create.test.ts). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftViewSource.ts:10 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

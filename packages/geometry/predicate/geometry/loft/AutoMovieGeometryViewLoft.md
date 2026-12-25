# src/geometry/loft/AutoMovieGeometryViewLoft.ts#AutoMovieGeometryViewLoft.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `create` holds 826 declarations (19811 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `create` holds 826 declarations (19811 lines) and was not read in full. 26 of 826 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/internal/loft/engineViewLoft/create.ts:87), `4` (src/internal/loft/engineViewLoft/create.ts:87), `10` (src/internal/unit-step/smootherstep.ts:7), `15` (src/internal/unit-step/smootherstep.ts:7) (329 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 11 test file(s) name `create` (src/geometry/construction/AutoMovieGeometryConstruction.test.ts, src/geometry/loft/AutoMovieGeometryLoftJet.test.ts, src/geometry/loft/AutoMovieGeometryLoftPoint.test.ts and 8 more), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryViewLoft.ts:43 and name it here.

- satisfied: false

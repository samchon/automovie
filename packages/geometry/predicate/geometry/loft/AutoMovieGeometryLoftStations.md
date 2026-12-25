# src/geometry/loft/AutoMovieGeometryLoftStations.ts#AutoMovieGeometryLoftStations.bisect

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `bisect` holds 491 declarations (9321 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `bisect` holds 491 declarations (9321 lines) and was not read in full. 24 of 491 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `8` (src/geometry/loft/AutoMovieGeometryLoftStations.ts:43), `48` (src/internal/loft/engineLoftStations/PROBES.ts:2), `4` (src/internal/loft/engineLoftPoint/lazy.ts:79), `5` (src/internal/loft/engineLoftPoint/lazy.ts:80) (277 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 1 test file(s) name `bisect` (src/geometry/loft/AutoMovieGeometryLoftStations.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftStations.ts:38 and name it here.

- satisfied: false

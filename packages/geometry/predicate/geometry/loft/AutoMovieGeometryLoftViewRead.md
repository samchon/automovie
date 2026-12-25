# src/geometry/loft/AutoMovieGeometryLoftViewRead.ts#AutoMovieGeometryLoftViewRead.jets

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `jets` holds 95 declarations (1401 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `jets` holds 95 declarations (1401 lines) and was not read in full. 6 of 95 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/loft/engineLoftViewRead/blend.ts:10), `4` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `1.5` (src/internal/curve/engineViewParameter/parameterJetTerms.ts:18), `30` (src/internal/loft/engineLoftViewRead/cap.ts:37) (82 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `jets` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftSection/jet.test.ts, src/internal/loft/engineLoftSection/nativeJet.test.ts, src/internal/loft/engineLoftSection/otherJet.test.ts and 1 more). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftViewRead.ts:24 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftViewRead.ts#AutoMovieGeometryLoftViewRead.values

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `values` holds 49 declarations (778 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `values` holds 49 declarations (778 lines) and was not read in full. 4 of 49 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `0.5` (src/internal/loft/engineLoftViewRead/blend.ts:10), `30` (src/internal/loft/engineLoftViewRead/cap.ts:37), `60` (src/internal/loft/engineLoftViewRead/cap.ts:38), `10` (src/internal/unit-step/smootherstep.ts:7) (25 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Broken. No test calls `values` through the public namespace. Only the declarations it forwards to are named in tests (src/internal/loft/engineLoftSection/nativePhase.test.ts, src/internal/loft/engineLoftSection/otherPhase.test.ts, src/internal/loft/engineLoftSection/phase.test.ts and 1 more). Repair: add a test of src/geometry/loft/AutoMovieGeometryLoftViewRead.ts:16 through the public namespace on unrelated shapes, sizes and axes, with each no-value result shown.

- satisfied: false

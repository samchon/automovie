# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Broken. The call closure of `at` holds 488 declarations (11062 lines) and was not read in full. The call path reaches `AutoMovieGeometryConstructionRelativeTolerance` (src/geometry/construction/AutoMovieGeometryConstructionRelativeTolerance.ts:14), which takes its value from a head's half-breadth. Repair: delete that part and write it over supplied inputs only, or move it to the package that owns that subject.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#named-method

Unproven. The call closure of `at` holds 488 declarations (11062 lines) and was not read in full. 21 of 488 declarations carry a citation-like comment. It carries numerals whose origin, unit and range were not verified, among them `4` (src/internal/surface-frame/engineLoftJet/stationOf.ts:182), `5` (src/internal/surface-frame/engineLoftJet/stationOf.ts:182), `6` (src/internal/surface-frame/engineLoftJet/stationOf.ts:185), `7` (src/internal/surface-frame/engineLoftJet/stationOf.ts:185) (288 distinct values). The method, its work and each limit's result were not checked. Repair: name the method and work with `@reference` at the internal declarations, state each constant's origin and each limit's result, then verify.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Unproven. 2 test file(s) name `at` (src/geometry/loft/AutoMovieGeometryLoftJet.test.ts, src/internal/solid-join/solidChainSurface.test.ts), but none is verified to vary unrelated shapes, sizes and axes and to show why each no-value result has nothing to give. Repair: add such a case through the public namespace for src/geometry/loft/AutoMovieGeometryLoftJet.ts:52 and name it here.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.carries

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`carries`, `AutoMovieGeometryLoftSection.regular`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `carries` (src/geometry/loft/AutoMovieGeometryLoftJet.ts:41) is decided solely by the chain's `solid` / section / layer frame-jet fields.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`carries`, `AutoMovieGeometryLoftSection.regular`) was read in full. Method: structural predicate checking whether `chain.solid` is present or every interval owner is regular and every layer provides `frame`, `frameSlopes` and `frameCurvatures`. Holds no numerical constant, tolerance or unbounded iteration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftJet.test.ts across chains with full jets (`true`) and chains missing `solid` and `frameCurvatures` (`false`).

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.normal

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`normal`, `AutoMovieGeometrySolidVector.cross`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `normal` (src/geometry/loft/AutoMovieGeometryLoftJet.ts:64) is decided solely by `jet.t`, `jet.s` and stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`normal`, `AutoMovieGeometrySolidVector.cross`, `hypotBinary64`) was read in full. Method: normalized cross product `(P_t x P_s) / |P_t x P_s|` using scaled IEEE-754 `hypotBinary64`, returning `null` when length is non-finite or `<= 1e-12` (declared singular-normal threshold). No unbounded iteration is used.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftJet.test.ts across unit and scaled (`1e-3..1e3`) orthogonal tangents, plus collinear, near-zero (`1e-14`) and infinite tangents returning `null`.

- satisfied: true

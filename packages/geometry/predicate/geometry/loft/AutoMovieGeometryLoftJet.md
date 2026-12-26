# src/geometry/loft/AutoMovieGeometryLoftJet.ts#AutoMovieGeometryLoftJet.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `sampler`, `stationOf`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `sampler`, `stationOf`) was read in full. Method: evaluates the exact product-rule 2-jet `P, P_s, P_t, P_ss, P_st, P_tt` of a jet-carrying loft chain from its frame Hermite jets, coefficient/native section jets, lift and relief derivatives (`stationOf` flat-frame tuple offsets `0..8`), returning explicit geometry refusal findings when required jets or domains are unavailable.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftJet.test.ts` and `src/geometry/loft/AutoMovieGeometryLoftWave28.test.ts` across unrelated scales (`0.5`, `3`) and rotated 3D frames, plus refusal on chains missing frame curvatures.

- satisfied: true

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

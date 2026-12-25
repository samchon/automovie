# src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts#AutoMovieGeometryLoftCoefficientSource.controls

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`controls`, `engineViewParameter/at`, `sameParameter`, `locateLayerBracket`, `endpoint`, `forward`, `poleStation`, `validate`, `AutoMovieGeometryStationHermite.weights`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`controls`, `AutoMovieGeometryStationHermite.weights`, `engineViewParameter/at`) was read in full. Method: validates bracket endpoints, maps `(from, to, station)` into the shared root/angle pole parameter (`AutoMovieGeometryConstructionRelativeTolerance = 5e-3`), and precomputes order-`0`/`1`/`2` Hermite basis weights, returning `null` for plain chains without a coefficient source.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` plus plain-chain `null`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts#AutoMovieGeometryLoftCoefficientSource.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `engineViewParameter/{prepare,contains,at}`, `readLoftSeamCurvatures`, `readLoftSeamSlopes`, `forward`, `poleStation`, `refuseGeometry`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `readLoftSeamCurvatures`, `readLoftSeamSlopes`) was read in full. Method: validates matching closed chain poles and strictly increasing pole-parameter coordinates, solves natural cubic seam curvatures (`1/6` cubic coefficient) and slopes across zero-padded pole endpoints, returning structured `refuseGeometry` on mismatched poles or non-increasing coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` plus mismatched-pole refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts#AutoMovieGeometryLoftCoefficientSource.weights

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`weights`, `weights`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `weights` (src/geometry/loft/AutoMovieGeometryLoftCoefficientSource.ts:39) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`weights`, `weights`) was read in full. Method: the chain rule over stored weights; a derivative at a pole throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

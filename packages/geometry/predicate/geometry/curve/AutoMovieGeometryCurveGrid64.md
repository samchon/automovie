# src/geometry/curve/AutoMovieGeometryCurveGrid64.ts#AutoMovieGeometryCurveGrid64.tessellate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`tessellate`, `AutoMovieGeometryBernsteinAlgebra64`, `AutoMovieGeometryBernsteinGrid64`, `AutoMovieGeometryBernsteinSubdivision64`, `AutoMovieGeometryPchipField64`, `admitNormalizedPhases64`, `locateSpan`, `hypotBinary64`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `tessellate` (src/geometry/curve/AutoMovieGeometryCurveGrid64.ts:12) is decided solely by the supplied curve paths, stations, guides, spacing and vertex budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`tessellate`, `AutoMovieGeometryBernsteinAlgebra64`, `AutoMovieGeometryBernsteinGrid64`, `AutoMovieGeometryBernsteinSubdivision64`, `AutoMovieGeometryPchipField64`, `admitNormalizedPhases64`, `locateSpan`, `hypotBinary64`, `refuseGeometry`) was read in full. Method: aligns normalized cubic Bezier station curves onto a common knot partition, interpolates across stations via PCHIP/Hermite Bernstein patches, converts millimetre positions (`0.001` m/mm) and subdivides to `resolutionMm` subject to caller `maxVertices >= 4` and internal hard cell cap (`500000`). Invalid names, non-increasing/non-finite stations, non-positive/non-finite spacing, invalid guides or exhausted budgets return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/curve/AutoMovieGeometryCurve.test.ts` and `src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts` across scaled (`0.5`, `4`) and rotated 3D path grids, plus refusals on `NaN` spacing, `NaN` stations and `NaN` guides.

- satisfied: true

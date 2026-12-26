# src/geometry/solid/AutoMovieGeometrySolidBlendChain.ts#AutoMovieGeometrySolidBlendChain.of

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`of`, `solidBlendChainOf`, `solidBlendChainStrip`, `solidCycleReadPolyline`, `hypotBinary64`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`of`, `solidBlendChainOf`, `solidBlendChainStrip`, `solidCycleReadPolyline`, `hypotBinary64`) was read in full. Method: samples `count` uniform columns (`count >= 8`, integer multiple of `4`), validates finite nonzero outward normal, builds the periodic quintic-Hermite strip (`solidBlendChainStrip`), and classifies non-winding part rails as `island` vs `hole` via a `1e-3 * span` probe along `partAcross`. Unsupported counts, null columns, vanishing/non-finite outward normals or unusable strips return `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidBlend.test.ts` across unrelated scales (`0.5`, `2`) and rotated 3D cylinder axes, plus `null` refusals for unsupported counts (`4`, `10`, `NaN`).

- satisfied: true

# src/geometry/solid/AutoMovieGeometrySolidBlendChain.ts#AutoMovieGeometrySolidBlendChain.strip

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`strip`, `solidBlendChainStrip`, `AutoMovieGeometrySplineCurve.interpolate`, `AutoMovieGeometryLoftJet.at`, `hypotBinary64`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`strip`, `solidBlendChainStrip`, `AutoMovieGeometrySplineCurve.interpolate`, `AutoMovieGeometryLoftJet.at`, `hypotBinary64`) was read in full. Method: constructs a periodic cubic B-spline loft chain whose station profile is the piecewise quintic Hermite span scaled by mean paired-rail chord length `L` (with `1/L` slopes and `1/L^2` curvatures) and oriented from the column-0 anchor cross product against `outward`. Unsupported column counts, non-positive/non-finite `L`, failed anchor jets or vanishing/non-finite orientation facing return `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/solid/AutoMovieGeometrySolidBlend.test.ts` across unrelated scales (`0.5`, `3`), 2-layer and interior-profiled 3-layer strips, plus `null` refusals on empty columns, unsupported count (`6`), zero outward normal and `NaN` outward normal.

- satisfied: true

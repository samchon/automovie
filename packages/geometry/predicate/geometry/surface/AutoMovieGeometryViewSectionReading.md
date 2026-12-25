# src/geometry/surface/AutoMovieGeometryViewSectionReading.ts#AutoMovieGeometryViewSectionReading.evaluate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`evaluate`, `engineConicArcField/read`, `engineConicHermiteField/read`, `lift`, `curvatureProduct`, `refuseGeometry`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `evaluate` (src/geometry/surface/AutoMovieGeometryViewSectionReading.ts:22) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`evaluate`, `engineConicArcField/read`, `engineConicHermiteField/read`, `lift`, `curvatureProduct`) was read in full. Method: scalarized 2nd-order forward-mode AD (Griewank & Walther *Evaluating Derivatives*) reading of conic arc or G2 Hermite source partials (`90`-double register layout in `engineConicHermiteField/read.ts`), followed by normal shape-derivative material-clock elimination (`lift.ts`) into the 6-lane radial jet `[r, r_s, r_phi, r_ss, r_sphi, r_phiphi]`. Refuses with a structured measurement error for out-of-range/`NaN` quarter, missing native/interior clock, missing G2 source patch, or nonpositive point norm / outward ray denominator.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `evaluate` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies parity with `ViewSectionField.read`, and verifies refusal on `NaN` quarter.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSectionReading.ts#AutoMovieGeometryViewSectionReading.validate

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`validate`, `patchMatches`, `samePrimal`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `validate` (src/geometry/surface/AutoMovieGeometryViewSectionReading.ts:11) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`validate`, `patchMatches`, `samePrimal`) was read in full. Method: structural metadata parity check across the `4` quarters (`validate.ts:21`) verifying matching primal values for extents, shoulders in `(0, 1)`, guides, curvatures, and 4-control/4-weight optional start/end patches (`patchMatches.ts`), returning `null` when consistent or a diagnostic reason string on failure, mismatch, or `NaN`. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `validate` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies `null` on valid preparations (and failure propagation via `read` on stale/broken preparations).

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewSectionConic.ts#AutoMovieGeometryViewSectionConic.fault

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`fault`, `geometryFault`, `engineViewConic/read`, `engineConicArc/radialJet`, `engineConicHermite/locate`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `fault` (src/geometry/curve/AutoMovieGeometryViewSectionConic.ts:45) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`fault`, `geometryFault`) was read in full. Method: checks conic preparation failure, finite positive measured girth (`!Number.isFinite(girth) || !(girth > 0)`), and delegates geometric positivity/convexity/box-support checks to `geometryFault`, returning `null` when sound or a diagnostic fault string otherwise.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `fault` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying `null` for measured positive girths and fault strings for zero and `NaN` girths.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewSectionConic.ts#AutoMovieGeometryViewSectionConic.geometryFault

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`geometryFault`, `engineViewConic/read`, `engineConicArc/radialJet`, `engineConicHermite/locate`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `geometryFault` (src/geometry/curve/AutoMovieGeometryViewSectionConic.ts:52) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`geometryFault`, `engineViewConic/read`, `radialJet`, `hermiteLocate`) was read in full. Method: samples `96` angular steps per quarter (`k * pi / 192` across all `4` quarters) checking admitted rays, `r > 0`, polar convexity numerator `r^2 + 2 r'^2 - r r'' >= -1e-12 r^2`, and box-support containment within `1 + 1e-6` relative slack (`geometryFault.ts:28-76`), returning `null` or the first diagnostic string.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `geometryFault` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying `null` on valid sections.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewSectionConic.ts#AutoMovieGeometryViewSectionConic.length

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`length`, `endLength`, `conicSpeedPanel`, `fastHypot2`, `GAUSS_LEGENDRE_8`, `hypotBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `length` (src/geometry/curve/AutoMovieGeometryViewSectionConic.ts:31) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`length`, `endLength`, `GAUSS_LEGENDRE_8`, `hypotBinary64`) was read in full. Method: adaptive 8-point Gauss–Legendre arclength quadrature (`GAUSS_LEGENDRE_8`, Burden & Faires *Numerical Analysis*) on reflected conic half-quarters `[lo, 0.5]` plus convex rational control-polygon/chord subdivision (`endLength.ts`, citing Gravesen 1997) on G2 end patches, with default target `1e-7`, `tolerance / 16` per end patch, `64 * eps` convergence floor, `MAX_DEPTH = 24`, and `8192` panel visit cap. Returns `null` on failed conics, zero/non-finite `axisScale`, nonpositive/`NaN` `tolerance` or extents, or exhausted depth/visit budget.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `length` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying positive finite arclength and `null` on zero/`NaN` `axisScale` and `NaN` `tolerance`.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewSectionConic.ts#AutoMovieGeometryViewSectionConic.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `curvatures`, `engineViewConic/create`, `NUMBER`, `build`, `end`, `turned`, `CIRCLE_TURN_PARAMETERS`, `ELLIPSE`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/geometry/curve/AutoMovieGeometryViewSectionConic.ts:11) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `curvatures`, `engineViewConic/create`) was read in full. Method: derives shared cyclic guide curvatures via `curvatures`, constructs the `4` guide jets at `g * pi / 2`, and builds the 4-quarter conic + Habib–Sakai G2 curve with its 17-point (`0..16`, midpoint `8`, `0.5`) native-turn quadrature partition via `engineViewConic/create`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `prepare` through the public namespace across scales `1e-2`, `1`, `1e2`.

- satisfied: true

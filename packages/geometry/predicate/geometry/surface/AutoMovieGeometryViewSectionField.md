# src/geometry/surface/AutoMovieGeometryViewSectionField.ts#AutoMovieGeometryViewSectionField.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `fromStation`, `engineConicPreparation/source`, `primal`, `AD`, `refuseGeometry`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/geometry/surface/AutoMovieGeometryViewSectionField.ts:20) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `fromStation`, `engineConicPreparation/source`, `primal`, `AD`) was read in full. Method: validates `4` positive extent 2-jets and `4` shoulder 2-jets inside `(0, 1)` (rejecting `NaN`/nonpositive/out-of-range entries independently per path), lifts them to 6-lane source-Hessian AD jets via `fromStation`, builds the 4-quarter conic + Habib–Sakai G2 source via `source` (`46`-slot 3-lane station register fast path), and projects primal numeric geometry via `primal`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals' (and the main section-field suite), calls `prepare` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies per-field refusal on malformed, zero, `>= 1`, and `NaN` inputs.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSectionField.ts#AutoMovieGeometryViewSectionField.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `validate`, `engineViewConic/read`, `evaluate`, `lift`, `curvatureProduct`, `refuseGeometry`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `read` (src/geometry/surface/AutoMovieGeometryViewSectionField.ts:28) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `validate`, `engineViewConic/read`, `evaluate`, `lift`) was read in full. Method: validates `4`-quarter source/geometry metadata parity (`validate`), locates the periodic polar ray on the conic or G2 Hermite patch (`engineViewConic/read`), evaluates forward-mode 2nd-order AD partials (`evaluate`), and lifts via the normal shape-derivative formula (`lift`). Refuses cleanly on stale/broken preparations, non-finite/unreached `phi`, or singular ray denominators.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts (both test cases) calls `read` through the public namespace across scales `1e-2`, `1`, `1e2`, homotheties, active G2 ends, and stale/broken preparation refusals.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewSectionField.ts#AutoMovieGeometryViewSectionField.readRay

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`readRay`, `validate`, `evaluate`, `engineConicArcField/read`, `engineConicHermiteField/read`, `lift`, `curvatureProduct`, `refuseGeometry`, `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `readRay` (src/geometry/surface/AutoMovieGeometryViewSectionField.ts:43) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`readRay`, `validate`, `evaluate`, `lift`) was read in full. Method: validates `4`-quarter metadata parity (`validate`) and evaluates forward-mode 2nd-order AD source partials directly at a pre-located numeric ray without repeating polar inversion (`evaluate` + `lift`). Refuses cleanly on malformed preparations or unsupported ray descriptors.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/surface/AutoMovieGeometryViewSectionField.test.ts, 'verifies readRay, ViewSectionReading and ViewSectionConic across scales and invalid/NaN refusals', calls `readRay` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying exact bit-identical parity with `read`.

- satisfied: true

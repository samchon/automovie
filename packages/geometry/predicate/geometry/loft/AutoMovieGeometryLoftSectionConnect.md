# src/geometry/loft/AutoMovieGeometryLoftSectionConnect.ts#AutoMovieGeometryLoftSectionConnect.active

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`active`, `bounds`, `engineLoftSectionSource/endpoint`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`active`, `bounds`, `engineLoftSectionSource/endpoint`) was read in full. Method: scans declared `sectionSpans` validating finite increasing bounds and `4`-quarter basis endpoints, returning the span holding `station` or `null` if none holds it, and refusing malformed bounds or endpoints.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` for both active and absent spans.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionConnect.ts#AutoMovieGeometryLoftSectionConnect.bounds

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`bounds`, `bounds`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `bounds` (src/geometry/loft/AutoMovieGeometryLoftSectionConnect.ts:41) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`bounds`, `bounds`) was read in full. Method: a read of the span's declared ends. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionConnect.ts#AutoMovieGeometryLoftSectionConnect.capture

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`capture`, `admitLayerStation`, `active`, `captureBasis`, `orientFamily`, `engineLoftSectionBoundary/read`, `engineLoftViewRead/jets`, `engineLoftSectionSource/{endpoint,validate}`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`capture`, `admitLayerStation`, `engineLoftSectionBoundary/read`, `engineLoftViewRead/jets`) was read in full. Method: admits `station` within `1e-9` mm of principal bounds, reads the native (`4`-quarter / `8`-scalar boundary) or basis family at `station`, and applies orientation sign `1 | -1`, returning structured refusal outside domain or on unavailable jets.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10` plus out-of-domain refusal.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftSectionConnect.ts#AutoMovieGeometryLoftSectionConnect.finish

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`finish`, `capture`, `engineLoftSectionBoundary/read`, `engineLoftSectionSource/{endpoint,validate}`) was read in full. Its transitive `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`finish`, `capture`, `engineLoftSectionBoundary/read`) was read in full. Method: validates bound endpoint layers and publishes native or mixed Hermite continuation `sectionSpans` between consecutive bound endpoints (`4`-quarter / `8`-scalar laws), returning structured refusals on inconsistent endpoints.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/loft/AutoMovieGeometryLoftSection.test.ts across scales `0.1`, `1`, `10`.

- satisfied: true

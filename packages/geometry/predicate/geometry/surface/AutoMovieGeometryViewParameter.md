# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `outsideParameter`, `AutoMovieGeometryConstructionRelativeTolerance`, `asinBinary64`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless relative geometric tolerance of the outline's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`at`, `outsideParameter`, `AutoMovieGeometryConstructionRelativeTolerance`, `asinBinary64`) was read in full. Method: maps station to identity (`undefined`), signed square-root distance (`root`), or `2 * asin(sqrt(a/span))` (`angle`) with dimensionless endpoint tolerance `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` of extent/span; throws `outsideParameter` for stations beyond the tolerance or non-finite/`NaN`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10` plus out-of-domain and `NaN` station throws.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.contains

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`contains`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`contains`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. Method: checks whether `station` lies inside the parameter's domain within the dimensionless relative tolerance `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` of the parameter's own extent or span, matching `at`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10` for identity, root, angle and out-of-domain stations.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.inverseJet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverseJet`, `inverseJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverseJet` (src/geometry/surface/AutoMovieGeometryViewParameter.ts:86) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`inverseJet`, `inverseJet`) was read in full. Method: closed-form derivatives of the square-root and angle inverse maps including finite pole limits; returns `null` outside their domain or for non-finite/`NaN` stations. Holds no constant beyond 0 to 3 and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10`, pole limit, out-of-domain `null`, and `NaN` station `null`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `parameterJetTerms`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `parameterJetTerms`) was read in full. Method: closed-form first and second station derivatives `[dx/ds, d2x/ds2]` (`(a*b)^(3/2)` denominator via `powBinary64(x, 1.5)` and factor `4` for angle), returning `null` at singular endpoints or outside the domain.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10` plus singular-endpoint `null`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jetRepresentable

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jetRepresentable`, `parameterJetTerms`, `dividesBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jetRepresentable`, `parameterJetTerms`, `dividesBinary64`) was read in full. Method: verifies before forming quotients that `1 / terms[0]` and `terms[1] / terms[2]` stay within binary64 `Number.MAX_VALUE`. No iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10` for interior and singular endpoints.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `refuseGeometry`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `refuseGeometry`) was read in full. Method: validates finite pole station for root maps and increasing endpoints with representable span `< Infinity` for angle maps, copying valid records or returning structured `refuseGeometry`. Holds no constant above 3 and no iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10` plus `NaN` pole and non-increasing angle refusals.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.station

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`station`, `sinBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`station`, `sinBinary64`) was read in full. Method: analytic inverse of `at`: identity (`undefined`), `pole +- x^2` (`root`), and symmetric `bottom + span * sin(x/2)^2` / `top - span * sin((pi-x)/2)^2` (`angle`). No tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10` verifying round-trip inversion with `at`.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.transferJet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`transferJet`, `at`, `contains`, `dividesBinary64`, `inverseJet`, `jet`, `jetRepresentable`, `parameterJetTerms`, `sameParameter`, `transferSharedAngleJet`, `AutoMovieGeometryMath.fitsBinary64Product`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`transferJet`, `transferSharedAngleJet`, `dividesBinary64`, `fitsBinary64Product`) was read in full. Method: chain-rule derivative transfer `[dx_src/dx_tgt, d2x_src/dx_tgt^2]` with symbolic square-root cancellation at shared root/angle poles (`4` denominator) and binary64 overflow checks (`fitsBinary64Product`); returns `null` outside either domain or on overflow.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/surface/AutoMovieGeometryViewParameter.test.ts across scales `0.1`, `1`, `10`, shared pole limits, and out-of-domain `null`.

- satisfied: true

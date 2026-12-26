# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.at

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`at`, `outsideParameter`, `AutoMovieGeometryConstructionRelativeTolerance`, `asinBinary64`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless relative geometric tolerance of the outline's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

With no map, [`at`](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.ts#L25-L37) returns the station unchanged, including NaN. A root or angle map throws on a nonfinite station. A root allows an excess of 0.005 times the larger absolute pole or station coordinate. An angle allows the same fraction of its span. A station outside the domain by at most that allowance in millimetres reads as the endpoint. A larger excess throws. A root takes the signed square root of the distance. An angle uses the nearer endpoint and twice the arcsine of the square root of the fractional distance, measured from zero or π.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [mapping case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L8-L40) checks identity at 7 and round trips at three scales. The [two throws](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L78-L79) use only the angle map. Check identity and both root directions at NaN and the two sides of each finite endpoint allowance.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.contains

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`contains`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance = 5e-3` is a dimensionless fraction of the parameter's own extent/span, free of subject knowledge. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [domain test](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.ts#L39-L49) returns true for identity. For a root, an infinite station makes the relative allowance infinite. Either infinity can then satisfy the signed gap comparison, while `at` throws. Reconcile the domain check with the mapped read at these limits.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public domain checks](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L10-L35) cover identity at −100, interior bottom-root and angle stations and a station below the angle interval. Compare `contains` with `at` at both root orientations, including infinite stations and the endpoint allowance.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.inverseJet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`inverseJet`, `inverseJet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `inverseJet` (src/geometry/surface/AutoMovieGeometryViewParameter.ts:86) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [inverse derivatives](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.ts#L82-L91) of identity are always `[1, 0]`, even at NaN. A root or angle returns `null` for a nonfinite station or a negative endpoint distance because there is no real inverse derivative there. Differentiating the signed square gives twice the square root of the pole distance and a second derivative of 2 or −2. For an angle, the first derivative is the product of the two square roots and the second is half the upper distance minus half the lower distance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [inverse case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L15-L57) checks identity at 7, reciprocal first derivatives at three scales and the bottom-root pole limit. Only [the angle case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L80-L81) checks `null` at NaN and −5. Check the distinct identity and root results, the top pole and both angle endpoints.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `parameterJetTerms`, `powBinary64`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [forward derivative](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.ts#L71-L80) returns `null` at an exact pole or angle endpoint, where the first derivative is singular. The second derivative divides by four times the pole distance raised to 3/2 for a root and twice the product of endpoint distances raised to 3/2 for an angle. Outside the domain a negative radicand can yield NaN in the returned pair. Establish the domain required before division and verify the unavailable result there.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public jet checks](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L46-L54) compare first derivatives to inverse derivatives at interior stations. [Only the lower angle endpoint](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L82) checks a singular result. Check both derivatives independently, including both root orientations, the upper endpoint and stations outside the domain.

- satisfied: false

# src/geometry/surface/AutoMovieGeometryViewParameter.ts#AutoMovieGeometryViewParameter.jetRepresentable

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The selected coordinate map and station determine the derivative terms. Only those terms and the binary64 range enter the quotient comparisons.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [quotient check](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.ts#L51-L61) returns true at an exact singular endpoint because there are no quotients to form. Elsewhere it compares denominators to numerator magnitudes divided by the largest finite binary64 number. Those thresholds can round down. Establish whether equality certifies a finite quotient before relying on it.

- satisfied: false

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [representability checks](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/surface/AutoMovieGeometryViewParameter.test.ts#L42-L44) cover interior stations and a bottom-root distance of `Number.MIN_VALUE`. This positive distance differs from the pole. Compare the check and the resulting jet at exact endpoints and on both sides of the overflow threshold.

- satisfied: false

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

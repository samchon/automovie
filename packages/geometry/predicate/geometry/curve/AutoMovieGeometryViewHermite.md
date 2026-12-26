# src/geometry/curve/AutoMovieGeometryViewHermite.ts#AutoMovieGeometryViewHermite.create

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`create`, `lowerFactor`, `refuseGeometry`, `AutoMovieGeometryConstructionRelativeTolerance`) was read in full. `AutoMovieGeometryConstructionRelativeTolerance` carries only a pure dimensionless relative tolerance (`5e-3`); no declaration in the closure carries any action, body, body part or scene object.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`create`, `lowerFactor`, `refuseGeometry`) was read in full. Method: constructs C2 quintic Hermite spans (`1/5`, `2/5`, `1/20` degree-5 Bernstein control hull checks; `1/6` natural cubic spline knot slope) with optional scalar range hull admission (`64` inward binary64 halvings via `lowerFactor` and `5e-3` relative knot tolerance). Invalid spans (`n < 2`, non-positive/non-finite span), inverted ranges, out-of-range knots or unrepresentable hulls return explicit geometry refusal findings.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in `src/geometry/curve/AutoMovieGeometryCurveWave28.test.ts` across unrelated scales (`0.25`, `10`) with declared range bounds, plus refusals on inverted range, out-of-range knots and `NaN` span.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewHermite.ts#AutoMovieGeometryViewHermite.critical

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`critical`, `rootsViewPolynomial`, `bracketedBisection`, `powBinary64` and its `binary64Operations` helpers) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `critical` (src/geometry/curve/AutoMovieGeometryViewHermite.ts:66) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`critical`, `rootsViewPolynomial`, `bracketedBisection`, `powBinary64`) was read in full. Method: Rolle's theorem recursive derivative root isolation on `(0, 1)` (`rootsViewPolynomial.ts`, Burden & Faires *Numerical Analysis*), classifying zero cuts within `max(64, 2 * degree) * Number.EPSILON * sum(|c_i|)` Horner rounding tolerance and refining sign-changing brackets via `bracketedBisection` to `(hi - lo) * 2^-59.5` (sub-ulp resolution). Flat or non-finite spans return `[]`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewHermite.test.ts, 'evaluates quintic spans, derivatives, third derivatives, linear extensions and interior critical points across scales', calls `critical` through the public namespace across scales `1e-2`, `1`, `1e2`, verifies exact analytical interior roots, and verifies `[]` on flat and `NaN` spans.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewHermite.ts#AutoMovieGeometryViewHermite.derivative

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`derivative`, `locateSpan`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `derivative` (src/geometry/curve/AutoMovieGeometryViewHermite.ts:38) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`derivative`, `locateSpan`, `searchSorted`) was read in full. Method: Horner differentiation of a quintic polynomial on the binary-searched knot span, with constant end slope and zero second derivative outside the knot range (`derivative.ts`). Numerals `4`, `5`, `6`, `12`, `20` are exact first- and second-derivative power-rule coefficients (`4`, `5`, `3*2`, `4*3`, `5*4`). There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewHermite.test.ts, 'evaluates quintic spans, derivatives, third derivatives, linear extensions and interior critical points across scales', calls `derivative` through the public namespace across scales `1e-2`, `1`, `1e2` at knots, interior points, and linear extensions.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewHermite.ts#AutoMovieGeometryViewHermite.read

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`read`, `locateSpan`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `read` (src/geometry/curve/AutoMovieGeometryViewHermite.ts:46) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`read`, `locateSpan`, `searchSorted`) was read in full. Method: single-span-lookup Horner evaluation of quintic value, first, and second derivatives (`read.ts`) with exact knot values and linear extension outside the knot range. Numerals `4`, `5`, `6`, `12`, `20`, `24`, `60` are exact factorial/power-rule coefficients (`4`, `5`, `3!`, `4*3`, `5*4`, `4!`, `5*4*3`). Throws `RangeError` when fewer than two knots (`last < 1`) are given.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewHermite.test.ts, 'evaluates quintic spans, derivatives, third derivatives, linear extensions and interior critical points across scales', calls `read` through the public namespace across scales `1e-2`, `1`, `1e2` and verifies `RangeError` on single-knot curves.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewHermite.ts#AutoMovieGeometryViewHermite.readThroughThird

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`readThroughThird`, `read`, `locateSpan`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `readThroughThird` (src/geometry/curve/AutoMovieGeometryViewHermite.ts:58) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`readThroughThird`, `read`, `locateSpan`, `searchSorted`) was read in full. Method: single-span-lookup Horner evaluation of quintic value and derivatives 1–3 (`read.ts`), returning `0` third derivative on linear extensions and throwing `RangeError` when `last < 1`. Numerals `4`, `5`, `6`, `12`, `20`, `24`, `60` are exact polynomial derivative coefficients.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewHermite.test.ts, 'evaluates quintic spans, derivatives, third derivatives, linear extensions and interior critical points across scales', calls `readThroughThird` through the public namespace across scales `1e-2`, `1`, `1e2`, verifying exact third derivative, zero outside knots, and `RangeError` on single-knot curves.

- satisfied: true

# src/geometry/curve/AutoMovieGeometryViewHermite.ts#AutoMovieGeometryViewHermite.value

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`value`, `locateSpan`, `searchSorted`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `value` (src/geometry/curve/AutoMovieGeometryViewHermite.ts:30) is decided by its arguments and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`value`, `locateSpan`, `searchSorted`) was read in full. Method: Horner evaluation of a quintic polynomial on the binary-searched knot span, with exact knot value at left endpoints and linear tangent extension outside the knot range (`value.ts`). Numeral `4` is the index of the 5th coefficient `c[4]`. There is no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

src/geometry/curve/AutoMovieGeometryViewHermite.test.ts, 'evaluates quintic spans, derivatives, third derivatives, linear extensions and interior critical points across scales', calls `value` through the public namespace across scales `1e-2`, `1`, `1e2` at knots, interior points, and linear extensions.

- satisfied: true

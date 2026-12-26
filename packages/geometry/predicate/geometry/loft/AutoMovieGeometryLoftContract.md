# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`jet`, `jet`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `jet` (src/geometry/loft/AutoMovieGeometryLoftContract.ts:56) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`jet`, `jet`) was read in full. Method: admission by the stated condition; a failed condition throws with the producer's name. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftContract.test.ts`, admitting bounded finite jets and refusing out-of-bound, `NaN`, and infinite entries.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.ring

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The producer supplies the ordered points in millimetres. Their count, component values and projected area determine admission. The producer name and layer number identify failures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [ring contract](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/loft/AutoMovieGeometryLoftContract.ts#L17-L25) requires finite x, y and z coordinates. A polygon needs at least three points. The shoelace sum of successive XZ pairs gives twice the signed area in square millimetres. Either sign passes. The sign check falls back to exact dyadic products when rounding cannot decide it. A nonfinite coordinate, short list or zero sum throws with the producer and layer. A passing check returns the borrowed points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public ring case](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#L36-L58) varies the horizontal radius of one square over 0.01, 1 and 500 mm. It checks collinear points, a pair of points and a triangle with nonzero projected area but a NaN y coordinate. Exercise an unrelated polygon in reverse order and after a translation large enough to obscure its area in rounded products.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.splineGap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`splineGap`, `splineGap`, `SPLINE_GAP_SHARE`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `splineGap` (src/geometry/loft/AutoMovieGeometryLoftContract.ts:106) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`splineGap`, `splineGap`, `SPLINE_GAP_SHARE`) was read in full. Method: relative knot-spacing floor `SPLINE_GAP_SHARE * |s_last - s_0|` with `SPLINE_GAP_SHARE = 1e-6` (dimensionless ratio bounding the natural-spline span condition ratio to `<= 1e6` across finite spans `1e-100` to `1e100`, documented in `src/internal/loft/engineLoftContract/SPLINE_GAP_SHARE.ts`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftContract.test.ts` across scales (`1e-3`, `1`, `1e3`) verifying `SPLINE_GAP_SHARE * |s_last - s_0|`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.stations

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`stations`, `stations`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `stations` (src/geometry/loft/AutoMovieGeometryLoftContract.ts:38) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`stations`, `stations`) was read in full. Method: a comparison of each rise with the caller's least step; a failed condition throws. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftContract.test.ts` across scales (`1e-3`, `1`, `1e3`), admitting strictly increasing spans and refusing short, closely spaced, and `NaN` station lists.

- satisfied: true

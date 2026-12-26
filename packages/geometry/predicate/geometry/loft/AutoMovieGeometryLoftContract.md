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

The call closure (`ring`, `ring`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `ring` (src/geometry/loft/AutoMovieGeometryLoftContract.ts:74) is decided by its arguments, the record it is called on and the stated constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`ring`, `ring`) was read in full. Method: the shoelace sum in x and z; only an exactly zero area is refused, as stated. It holds no constant beyond 0 to 3 of that definition, and no tolerance or iteration limit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftContract.test.ts` across scales (`0.01`, `1`, `500`), admitting positive-area rings and refusing collinear or fewer-than-3-point rings.

- satisfied: true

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

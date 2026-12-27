# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.jet

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The producer supplies the derivative entries and the magnitude bound in matching units. Its name labels a rejected entry. No part of the check interprets the coordinate system that supplied those numbers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [admission loop](../../../src/internal/loft/engineLoftContract/jet.ts) implements the public componentwise bound directly. Every entry must be finite and its absolute value at most the supplied bound. An empty jet passes vacuously. The first offending index throws with the producer and bound. A successful check returns the original row.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public jet test](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts) checks the bounds at −10 and 10 and rejects 10.1 and positive infinity. It leaves rejection of a NaN entry unverified.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.ring

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The producer supplies the ordered points in millimetres. Their count, component values and projected area determine admission. The producer name and layer number identify failures.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [ring contract](https://github.com/samchon/automovie/blob/17f190b845e61e249ac2259ad3527a9a24c0ad7d/packages/geometry/src/geometry/loft/AutoMovieGeometryLoftContract.ts#L17-L25) requires finite x, y and z coordinates. A polygon needs at least three points. The shoelace sum of successive XZ pairs gives twice the signed area in square millimetres. Either sign passes. The sign check falls back to exact dyadic products when rounding cannot decide it. A nonfinite coordinate, short list or zero sum throws with the producer and layer. A passing check returns the borrowed points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public ring tests](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts) admit squares of radii 0.01, 1 and 500 mm, then a six-vertex concave outline in either order. Removing a 3 by 2 notch from a 5 by 3 rectangle gives twice-area magnitude 18. Translating both axes by either sign of 2⁴⁰ mm makes the rounded shoelace sum zero. The original points still pass by identity. The tests reject a collinear slope at each translation and a separate two-point input. Rejection of a nonfinite height remains unverified.

- satisfied: false

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.splineGap

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

Only the first and last supplied stations set the span. Changing interior samples, a layer name or a frame cannot change this spacing recommendation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [spline spacing policy](../../../src/internal/loft/engineLoftContract/SPLINE_GAP_SHARE.ts) uses one millionth of the absolute span in millimetres. A gap satisfying this floor limits span divided by gap to one million. This bounds a spacing ratio only. The documented span range 1e−100 through 1e100 keeps even the squared lower gap in the normal binary64 range. The caller checks the actual rises separately.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Tested through the public namespace in `src/geometry/loft/AutoMovieGeometryLoftContract.test.ts` across scales (`1e-3`, `1`, `1e3`) verifying `SPLINE_GAP_SHARE * |s_last - s_0|`.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.stations

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The declaration orders the stations and supplies a least rise in millimetres. The producer and layer index occur in failure messages only.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The [station check](../../../src/internal/loft/engineLoftContract/stations.ts) needs two samples to define an interval. A finite positive minimum and finite stations are required. Each successive difference must meet that minimum, including equality. A violation throws at the first bad entry or premise. Otherwise the list is returned unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

The [public station test](../../../src/geometry/loft/AutoMovieGeometryLoftContract.test.ts) checks increasing spans at scales 0.001, 1 and 1000. It rejects a single station and a gap below the specified minimum. Rejection of a NaN station remains unverified.

- satisfied: false

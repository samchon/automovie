# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.stations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A station list must rise by at least a stated positive step between neighbours. The refusal names the producer and the first layer that does not.

[AutoMovieGeometryLoftContract.stations](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts) calls [stations](../../../src/internal/loft/engineLoftContract/stations.ts).

The input is any list of stations in millimetres with the least step that its producer needs. The result is the same list marked as admitted, so a chain, spline or seam that divides by the steps can rely on them. The least step comes from the caller, for example from `splineGap`. The operation holds no distance of its own and names no model.

The order of the stations of a loft is a static property of its shape, so the check belongs to Geometry. It throws at the producer. [engineViewOutline/create](../../../src/internal/curve/engineViewOutline/create.ts) and [prepareContourDocument64](../../../src/internal/curve/engineCurve/prepareContourDocument64.ts) return findings under rules of their own. The first accepts a step beyond binary64 that its coordinate can still hold. The second states no least step.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#stations and splineGap admit strictly increasing spans across scales and refuse degenerate station lists`

`src/internal/loft/engineLoftContract/stations.test.ts#refuses a nonpositive least step before reading the list`

`src/internal/loft/engineLoftContract/stations.test.ts#names the first layer that rises less than the least step`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation admits a list. It builds no shape and sums no mass.
- Shape construction: Reviewed and rejected. No shape is requested.
- Spatial queries: Reviewed and rejected. The order of the list is the subject of the check, so it must not be sorted first.
- Coupling: Reviewed and rejected. Each step depends on two neighbours only.
- Numerical decisions: Reviewed and applied. n stations take n reads and n − 1 subtractions, because each station is carried to the next step. Reading both ends of every step takes 2(n − 1). A step that overflows is refused.
- Approximation: Reviewed and rejected. The stations are returned unchanged. A step is compared after one rounding, so a step within one rounding of the limit can fall on either side.

The cases check a step equal to the limit and one below it. No case checks the neighbours of the limit or an overflowing step, and no case counts the reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The admitted list is the given array with a type mark, so nothing is copied. The mark does not follow a later edit of the array, and the caller must admit it again. The check keeps nothing, so a restored list is admitted as before. No case edits a station and restores it.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.jet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Every entry of a jet must stay within an inclusive bound. The refusal names the producer and the first entry beyond it.

[AutoMovieGeometryLoftContract.jet](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts) calls [jet](../../../src/internal/loft/engineLoftContract/jet.ts).

The input is any list of values, slopes or curvatures with the greatest magnitude that its consumer can take. The result is the same list marked as admitted. The bound comes from the caller, and [FINITE](../../../src/internal/loft/engineLoftContract/FINITE.ts) serves a producer that only has to exclude an overflow. The operation holds no size of its own and names no model.

The values and slopes of the layers of a loft describe its static shape, so the check belongs to Geometry. It throws at the producer. The outline and axis factories return findings or null for derivatives that they compute themselves.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#jet admits values within its bound and refuses one outside it`

`src/internal/loft/engineLoftContract/jet.test.ts#refuses the first entry beyond the bound, naming the producer`

`src/internal/loft/engineLoftContract/jet.test.ts#refuses an overflowed entry under the finite bound`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation admits numbers. It builds no shape and sums no mass.
- Shape construction: Reviewed and rejected. No shape is requested.
- Spatial queries: Reviewed and rejected. The entries have no places.
- Coupling: Reviewed and rejected. Each entry is checked alone.
- Numerical decisions: Reviewed and applied. n entries take n comparisons, and a failure at entry i ends after i + 1. The comparison is exact, so an entry equal to the bound is admitted.
- Approximation: Reviewed and rejected. The given entries are checked. Values between samples need a bound of their own from the producer.

The cases check both signs at the bound. No case checks the next representable value or counts the comparisons.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The admitted jet is the given array with a type mark. The mark does not follow a later edit of an entry or a smaller bound. The check keeps nothing, so a restored jet is admitted as before. No case edits an entry and restores it.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.ring

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A layer ring must enclose signed area in its XZ projection. A ring that stands upright fails although it has area in space. The refusal names the producer and the layer.

[AutoMovieGeometryLoftContract.ring](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts) calls [ring](../../../src/internal/loft/engineLoftContract/ring.ts).

The input is any ring of points in millimetres. The result is the same ring marked as admitted, for a chain whose layers lie across the vertical. The horizontal plane is part of the stated contract. A section that stands at another angle is admitted by `hasArea` of the contour curves, which asks for no horizontal area.

Either winding, any position and any shape of ring pass by the one property that the exact sum is not zero. The operation has no tolerance and names no model. An exact planar sign and the shape of a loft both belong to Geometry. [tessellateContourPath64](../../../src/internal/curve/engineCurve/tessellateContourPath64.ts) asks for a positive winding, which is a narrower condition, and reads the sign itself.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#retains a translated concave ring in either winding even when rounded area vanishes`

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#ring admits closed rings with non-zero horizontal area across scales and refuses collinear or short rings`

`src/internal/loft/engineLoftContract/ring.test.ts#certifies translated triangles at 2^27 where naive shoelace cancels to zero, and rejects translated collinear points`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation needs one sign. It computes no centroid, face or mass.
- Shape construction: Reviewed and rejected. No shape is built.
- Spatial queries: Reviewed and rejected. The ring order gives both ends of each edge.
- Coupling: Reviewed and rejected. All edges add to one sum.
- Numerical decisions: Reviewed and applied. n points give 2n products and one exact sign of their sum. A rounded sum loses the sign of a small ring far from the origin, which the public case shows at 2^40.
- Approximation: Reviewed and rejected. The sign is exact for the given coordinates. It does not show that the ring avoids itself, and a ring whose lobes cancel is refused.

The products are listed before their sign is computed, which stores 2n pairs. The filter behind the sign belongs to the binary64 helpers, and no case here counts its exact fallbacks.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The admitted ring is the given array with a type mark. An edit in X or Z needs a new admission. An edit in Y leaves the answer unchanged. No case makes such an edit and restores it.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryLoftContract.ts#AutoMovieGeometryLoftContract.splineGap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The least gap between spline knots is a fixed share of the distance from the first to the last station. The share is one millionth and is stated with its reason in [SPLINE_GAP_SHARE](../../../src/internal/loft/engineLoftContract/SPLINE_GAP_SHARE.ts).

[AutoMovieGeometryLoftContract.splineGap](../../../src/geometry/loft/AutoMovieGeometryLoftContract.ts) calls [splineGap](../../../src/internal/loft/engineLoftContract/splineGap.ts). [engineViewOutline/create](../../../src/internal/curve/engineViewOutline/create.ts) uses the gap to refuse knots that stand too close.

`src/geometry/loft/AutoMovieGeometryLoftContract.test.ts#stations and splineGap admit strictly increasing spans across scales and refuse degenerate station lists` covers three scales. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation returns one number from two reads, whatever the length of the list. Finding the extremes would read all n stations and give the same span for an ordered list.
- Shape construction: Reviewed and rejected. No shape is requested.
- Spatial queries: Reviewed and rejected. The two ends are known by their index.
- Coupling: Reviewed and rejected. The gap depends on two stations.
- Numerical decisions: Reviewed and applied. If the span overflows, both ends are multiplied by the share before they are subtracted, so the gap stays representable. No sign is decided.
- Approximation: Reviewed and rejected. The share is a stated rule and no measured error bound of a particular spline. A span below about 2.5e-318 can round its gap to zero, and the consumer must then refuse repeated knots itself.

No case covers an overflowing span or a gap that vanishes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Nothing is kept. Only the first and the last station invalidate the gap. No case moves an inner station and checks that the gap stays.

- satisfied: true

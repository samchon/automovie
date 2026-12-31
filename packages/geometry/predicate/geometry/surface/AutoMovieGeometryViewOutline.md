# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[create.ts](../../../src/internal/curve/engineViewOutline/create.ts) prepares one outline: values over stations, with optional derivatives, limits and a root or angle parameter. [prepareOriginAxis.ts](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts) calls it for the moving origin of level and parallel axes. [rollViewAxis.ts](../../../src/internal/view-loft-inputs/rollViewAxis.ts) calls it for the angle of a rolled axis. One reads millimetres and the other radians, under the same law.

Faults of the knots, the poles, the parameter and the declared limits are reported together, each at its own path. A pole knot is judged only on ordered knots, and an authored parameter is compared with the poles only when both are valid. An admitted outline then reports every interval whose slope overflows. A constrained one reports every knot outside its limits, every derivative that leaves them and every interval whose coefficients overflow. Warnings are kept.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One pass copies the knots and gathers what the later checks need. The constrained interpolation is built only for a declared derivative or limit.
- Shape construction: Reviewed, nothing to apply. An outline has no faces.
- Spatial queries: Reviewed, nothing to apply. Knots are given in station order.
- Coupling: Reviewed and applied. The curvatures of a natural spline depend on each other in one row of neighbours. One direct solve settles them in work proportional to the n knots, where a full matrix would take work proportional to n cubed. The constrained interpolation starts from that spline.
- Numerical decisions: Reviewed, no exact predicate applies. Knots need a representable gap. A pole knot may differ from zero by half a percent of the largest value. Slopes, curvatures and quintic coefficients that overflow are refused.
- Approximation: Reviewed. The interpolation defines the shape between the knots, so there is no other curve to approximate.

`src/internal/curve/engineViewOutline/create.test.ts#refuses natural spline coefficients that overflow` and `src/internal/curve/engineViewOutline/create.test.ts#builds a Hermite curve only when a jet or range is declared` cover the choices. `src/internal/curve/engineViewOutline/create.test.ts#reports the independent faults of one outline together and in order` covers three faults in one outline. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The outline owns its knots and coefficients, and every reader uses them. An axis prepares an outline that several coordinates share once. An edit of a knot, derivative, limit or parameter needs a new outline.

`src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity` counts source reads and compares an undo. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.criticalStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[criticalStations.ts](../../../src/internal/curve/engineViewOutline/criticalStations.ts) lists every knot and every isolated station where the outline's slope vanishes, in order and without repeats. The extreme values of an outline lie among them.

[prepareOriginAxis.ts](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts) names these stations as marks of a level or parallel axis, once for each distinct outline. Between two marks every coordinate of the origin only rises or falls. [mergeAxisMarks.ts](../../../src/internal/view-loft-inputs/mergeAxisMarks.ts) adds the marks to the stations of a loft's wall, so that a bend between two sections is drawn. [prepareLoftForm.ts](../../../src/internal/section-form/prepareLoftForm.ts) requests them for every loft and [meshLoftWithSeam.ts](../../../src/internal/part-model/meshLoftWithSeam.ts) for lofts that a seam joins. A column that drifts sideways and a loft with tilted parallel planes take the same call.

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws the bends of a loft whose every quarter lies on the chord` compares such a loft with the same one without the marks. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each span needs only the roots of its derivative. No values are computed.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to skip. Any span can hold a root, and all are asked for.
- Coupling: Reviewed and applied. The spans are independent once the coefficients exist, so n knots need n - 1 separate solves.
- Numerical decisions: Reviewed and applied. A constant span has no isolated root and adds nothing. A cubic span whose slope coefficients overflow is solved at a smaller positive scale, which keeps its roots, so the operation needs no refusal. Other cubic spans keep their unscaled coefficients. The quadratic solver decides a nearly double root by the exact sign of its discriminant. A quintic span with a stationary value inside its rounding is settled by exact isolation of its roots.
- Approximation: Reviewed and applied. A cubic span has closed roots. A quintic span isolates them within a millionth of the span's parameter. The slope is zero at a root, so the value misses only by the square of that error.

The scale's bound was derived by hand from finite curvatures and a finite mean slope, which `AutoMovieGeometryViewOutline.create` ensures. `src/internal/curve/engineViewOutline/criticalStations.test.ts#keeps the roots of a span whose slope coefficients overflow` reaches the overflow. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation reads prepared coefficients and returns a new list. It keeps nothing, so a restored outline gives the list of a fresh one. `src/internal/curve/engineViewOutline/criticalStations.test.ts#nested station mapping preserves both roots of the current span` covers a nested call.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.distanceStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[distanceStations.ts](../../../src/internal/curve/engineViewOutline/distanceStations.ts) lists the stations of part of an outline where its graph can be nearest to a point: the ends, the knots between them and the perpendicular feet. A foreign interval is refused.

The inputs are a prepared outline, a point in the same chart and length unit, and an interval. The result is every station at which the least distance can lie. It is a static query about a curve, which Geometry owns, and it names no model or use. `src/internal/curve/engineViewOutline/distanceStations.test.ts#finds the nearest station on the parabola y = s²` and `src/internal/curve/engineViewOutline/distanceStations.test.ts#adds the foot of the perpendicular to the domain ends` ask it of a curve and of a line.

Natural and constrained outlines over the station, a root and an angle all have an answer. Over an angle the slope of the squared distance holds a sine and its second harmonic, whose roots [rootsViewSinPolynomial.ts](../../../src/internal/exact-polynomials/rootsViewSinPolynomial.ts) isolates. `src/internal/curve/engineViewOutline/distanceStations.test.ts#finds a foot on an outline over an angle` places a point on a known normal, and `src/internal/curve/engineViewOutline/distanceStations.test.ts#finds a point on a level outline over an angle` leaves the two sines alone. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only spans that overlap the interval are solved. An interval of one station needs no solve.
- Shape construction: Reviewed, nothing to apply. The graph is queried without sampling.
- Spatial queries: Reviewed and applied. One binary search over the knots also names the first span. An interval over k of n spans needs k solves, where a search of the whole outline needs n.
- Coupling: Reviewed and applied. Station and value enter one equation, scaled by their common largest coefficient. Over an angle the value gives its polynomial and the station its two sines.
- Numerical decisions: Reviewed and applied. A coefficient that vanishes under scaling, or a product that underflows or overflows, is refused with its span instead of losing a root. An angle span whose roots cannot be isolated returns the finder's finding with the span's index. Two stations so close that they share one parameter have no root between them, and only the ends are listed. No exact predicate applies.
- Approximation: Reviewed and applied. Roots are isolated within a millionth of the span's parameter. The squared distance is stationary at a root, so it misses only by the square of that error. For a point on the graph the distance itself can miss by the first power, far below the limit of 0.5% of the extent.

`src/internal/curve/engineViewOutline/distanceStations.test.ts#locates subdomain spans in O(log N) instead of scanning all N spans and knots (NM17)` bounds the reads. `src/internal/curve/engineViewOutline/distanceStations.test.ts#lists a station as near as a dense scan's over an angle` compares the list with 4,001 samples of a natural and a constrained outline. `src/internal/curve/engineViewOutline/distanceStations.test.ts#returns the ends of a domain whose stations share one angle` covers the close stations. The focused local run passes. No scan covers outlines over the station or a root.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Changing the point or the interval prepares nothing again. The list belongs to one call. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity` compares a restored query. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.scale

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[scale.ts](../../../src/internal/curve/engineViewOutline/scale.ts) converts an outline declaration to other units. Stations, poles and angle limits take one factor. Values, derivatives and value limits take the other. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it to convert the origin of level axes from metres, and [scaleOrigin.ts](../../../src/internal/surface-frame/engineViewParallelAxis/scaleOrigin.ts) to convert and to copy the origin of parallel axes.

Derivatives are declared over the outline's whole normalized parameter, which has no unit, so they take the value factor alone for every kind of parameter. A station scale that is not positive throws, as a caller's structural fault. Production passes only the constants 1 and 1000.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One pass multiplies the declared numbers. No interpolation is prepared, where scaling a prepared outline would need one first.
- Shape construction: Reviewed, nothing to apply.
- Spatial queries: Reviewed, nothing to apply.
- Coupling: Reviewed, nothing to solve. A negative value factor exchanges the lower and upper limit.
- Numerical decisions: Reviewed, no exact predicate applies. An open limit stays open.
- Approximation: Reviewed, nothing to fit. Each product is rounded once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result shares no record with its input, so an edit of one cannot reach the other. Converting costs one pass, so nothing is kept. The level and parallel axes convert an outline that their coordinates share once.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewOutline.ts#AutoMovieGeometryViewOutline.supportStations

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[supportStations.ts](../../../src/internal/curve/engineViewOutline/supportStations.ts) lists the stations where a weighted sum of station and value can be extreme on part of an outline: the ends, the knots between them and the interior roots. It serves every kind of parameter. A foreign interval and an overflowing derivative are refused with the span.

The inputs are a prepared outline, two weights and an interval. The weights state a direction in the chart of station and value, and the result holds every station at which the outline can reach farthest along it. It is a static query about a curve, which Geometry owns. Natural and constrained outlines over the station, a root and an angle all have an answer, and no rule depends on what the values describe.

`src/internal/curve/engineViewOutline/supportStations.test.ts#adds the stationary point of slope s + k f(s) to the domain ends`, `src/internal/curve/engineViewOutline/supportStations.test.ts#maximizes a quintic against its independently specified linear tilt` and `src/internal/curve/engineViewOutline/supportStations.test.ts#bounds the station and support errors for a linear function of angle` ask it of a parabola, a quintic and an outline over an angle.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a value weight the sum is linear in the station, so the ends and knots are returned without a solve.
- Shape construction: Reviewed, nothing to apply. The graph is queried without sampling.
- Spatial queries: Reviewed and applied. One binary search over the knots also names the first span. An interval over k of n spans needs k solves, where a search of the whole outline needs n.
- Coupling: Reviewed and applied. The station's own derivative joins the span's polynomial. For an angle it adds a sine term, which has its own root finder.
- Numerical decisions: Reviewed and applied. Overflowed coefficients are refused, because a root finder would return no candidate for them. An angle span whose roots cannot be isolated returns the finder's finding with the span's index. Two stations so close that they share one parameter have no root between them, and only the ends are listed, as `src/internal/curve/engineViewOutline/supportStations.test.ts#returns the ends of a domain whose stations share one angle` asks. The focused local run passes.
- Approximation: Reviewed and applied. Roots are isolated within a millionth of the span's parameter. The sum is stationary at a root, so it misses only by the square of that error.

`src/internal/curve/engineViewOutline/supportStations.test.ts#locates subdomain spans in O(log N) instead of scanning all N spans and knots (NM17)` bounds the reads. No dense scan has been compared with the list.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Changing the weights or the interval prepares nothing again. The list belongs to one call. `src/geometry/surface/AutoMovieGeometryViewOutline.test.ts#prunes subdomain queries in O(log N + K), reads knots once on create, and preserves edit/undo parity` compares a restored query. The focused local run passes.

- satisfied: true

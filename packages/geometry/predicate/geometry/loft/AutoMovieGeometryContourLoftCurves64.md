# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.at

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A phase along a closed polyline selects one edge by arc length, including the edge from the last point to the first. The phase wraps into one turn, so negative phases read the same chart.

[AutoMovieGeometryContourLoftCurves64.at](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [at](../../../src/internal/loft/engineContourLoftCurves64/at.ts), which shares [readCurveSpan](../../../src/internal/loft/engineContourLoftCurves64/readCurveSpan.ts) with `sample`.

The input is the chart that `curve` prepares from any closed ring, and one phase. The result is the one point at that share of the perimeter. A request for a single place, or for places at uneven phases, is answered without the even series that `sample` walks. [exterior](../../../src/internal/loft/engineContourLoftCurves64/exterior.ts) needs 64 even points and therefore uses `sample`.

The operation reads points and lengths only. It has no threshold and knows no contour, unit or model. A static point on a curve belongs to the shapes of Geometry.

`src/internal/loft/engineContourLoftCurves64/at.test.ts#wraps the phase into one turn, negative phases included` and `src/internal/loft/engineContourLoftCurves64/at.test.ts#reads a zero-width span as its start point` describe the operation. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One probe returns one point. It builds no shape and sums no mass.
- Shape construction: Reviewed and applied. The probe interpolates between two stored points and constructs no other vertex.
- Spatial queries: Reviewed and applied. Bisection over the cumulative lengths of n points takes at most ⌈log₂n⌉ + 4 prefix reads with the interpolation. A walk from the first edge reads up to n prefixes for a phase near the end.
- Coupling: Reviewed and rejected. One edge gives all three coordinates, so there is no system to solve.
- Numerical decisions: Reviewed and rejected. The operation decides an order between stored lengths and no geometric sign. An edge of zero length returns its start.
- Approximation: Reviewed and rejected. The point lies on the stored edge up to the rounding of one interpolation. The distance to a smooth source belongs to the caller that sampled it.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary-search at, O(n+count) monotonic sample sweep, early-exit hasArea, adaptive partition/tessellate residuals and edit/undo parity` compares the reads with the stated bound for 64 and 128 points. Its run on the present source and an independent review are outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller prepares one chart with `curve`, and every probe reads its lengths without preparing them again. The probe writes nothing. A changed point invalidates the chart, and the caller replaces it. The answer depends on the chart and the phase alone, so an undone edit gives the bits of a fresh chart.

No case edits a point and compares this probe with a fresh chart. The edit and undo control covers `sample` only.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.centroid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The centre is the arithmetic mean of the given samples in their own frame. Uneven sampling moves it. An empty list has no centre and throws a `RangeError`.

[AutoMovieGeometryContourLoftCurves64.centroid](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [centroid](../../../src/internal/loft/engineContourLoftCurves64/centroid.ts). [exterior](../../../src/internal/loft/engineContourLoftCurves64/exterior.ts) needs a place to measure distances from. It serves every strip that [tessellateContourStrip64](../../../src/internal/curve/engineCurve/tessellateContourStrip64.ts) joins, whatever contour the ring comes from. The mean reads points only and knows no ring, contour or model.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#averages finite samples despite cancellation or an overflowing partial sum` covers the exact path. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The mean needs three sums. It requests no area, triangulation or mass.
- Shape construction: Reviewed and rejected. The operation returns one point and builds no shape.
- Spatial queries: Reviewed and rejected. Every sample contributes, so an index cannot skip one.
- Coupling: Reviewed and applied. The axes are independent. Only an axis whose magnitudes add up beyond binary64 takes the exact path.
- Numerical decisions: Reviewed and applied. For n points an ordinary axis takes n compensated additions, one final addition and one division, and no big integer. The earlier law converted all 3n coordinates to big integers. A finite sum of magnitudes bounds every partial sum, so no partial sum overflows on the ordinary path.
- Approximation: Reviewed and applied. The remainder of each addition is kept in a second sum. The error is one rounding of the mean plus a term of order n²ε² times the mean magnitude of the samples. The exact path rounds once.

The caller compares distances from the centre, so an error of this size only decides between points that are equally far within rounding. The bound follows from the source. No case counts the big integer conversions or compares the ordinary path with an exact mean on cancelling samples.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Three triples of sums live for one call. One call reads each sample once, or a second time on an axis that overflows. A changed coordinate changes the whole mean, so there is nothing to retain, and an undone edit repeats the same additions.

No case changes and restores a sample.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.controls

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A leaf either holds its four controls or names its source cubic, a depth and a path of halves from the high bit down. Both forms describe the same restriction. A leaf without either throws.

[AutoMovieGeometryContourLoftCurves64.controls](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [controls](../../../src/internal/loft/engineContourLoftCurves64/controls.ts). [refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts) measures and splits leaves through it, [splitContourLeaf64](../../../src/internal/curve/engineCurve/splitContourLeaf64.ts) cuts a leaf at a slit and [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) places the points of new leaves.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary ancestry and refuses malformed leaf paths and chord limits`

`src/internal/loft/engineContourLoftCurves64/controls.test.ts#refuses a leaf without its generating restriction`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A stored net costs no arithmetic. The operation requests no mesh and no mass.
- Shape construction: Reviewed and applied. Depth d takes d halvings of one owned net, each with 18 coordinate mixes, and allocates four points once. A split per level would build both halves although one is never read.
- Spatial queries: Reviewed and rejected. The path bits name each half, so nothing is searched.
- Coupling: Reviewed and rejected. Each level restricts the result of the level before it.
- Numerical decisions: Reviewed and rejected. The operation makes no geometric decision. It checks the depth and path before shifting bits.
- Approximation: Reviewed and rejected. A direct restriction to the final interval would need fewer steps, but its rounding could differ from the neighbouring leaf. The halvings mix the same pairs in the same order as a split, so both leaves keep the same bits at their common end.

A halving chains three mixes, and each moves a coordinate by at most ε times the largest coordinate. Thirty halvings therefore move a control by at most 90ε of that coordinate. The bound follows from the source. The closed span case named for `tessellate` compares every reconstructed control with the retained net by its bits. No case counts allocated points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation returns a stored net as it stands and rebuilds a missing one without writing to the leaf. It keeps no cache on its input. [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) and [partition](../../../src/internal/loft/engineContourLoftCurves64/partition.ts) return leaves with the net that their refinement already built. Every leaf that the three callers read therefore costs no rebuild.

A compact leaf from outside is rebuilt at each read, in at most thirty halvings. `partition` rebuilds a compact source once and keeps the net for its own work. A changed source, depth or path gives a new net at the next read, and its undo gives the former bits.

The former operation stored the net on the leaf, which hid the rebuilds of knots that had been stripped of theirs. `src/internal/loft/engineContourLoftCurves64/controls.test.ts#rebuilds a half-path restriction high bit first and leaves the leaf unchanged` reads a frozen leaf twice, which throws at any write. `src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary ancestry and refuses malformed leaf paths and chord limits` does so at depth 30. The focused local check passed.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.curve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

An ordered point list becomes a chart of cumulative lengths in its own unit. The closing edge counts although the first point is not repeated. A perimeter beyond binary64 has no phases and throws a `RangeError`.

[AutoMovieGeometryContourLoftCurves64.curve](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [curve](../../../src/internal/loft/engineContourLoftCurves64/curve.ts). [exterior](../../../src/internal/loft/engineContourLoftCurves64/exterior.ts) needs the chart to take points evenly along any ring that a contour strip starts from. The chart reads points only and knows no contour or model.

The focused local check passed. The last one takes finite edges whose sum fits and others whose sum does not.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#indexes, samples, centres, partitions, tessellates and orients closed contours across scales`

`src/internal/loft/engineContourLoftCurves64/curve.test.ts#indexes a closed polyline by cumulative arc length, closing edge included`

`src/internal/loft/engineContourLoftCurves64/curve.test.ts#measures a single point as a zero-length loop`

`src/internal/loft/engineContourLoftCurves64/curve.test.ts#throws for finite edges whose sum exceeds binary64`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The chart holds n + 1 lengths for n points and no other property.
- Shape construction: Reviewed and applied. The points are borrowed. No point is resampled.
- Spatial queries: Reviewed and applied. n distances are measured once. Measuring them again for each of q phases would take up to qn.
- Coupling: Reviewed and rejected. Each length adds one distance to the length before it.
- Numerical decisions: Reviewed and applied. One comparison with infinity refuses a perimeter that would turn later points into undefined numbers. No sign is decided.
- Approximation: Reviewed and rejected. The polygon is the measured shape. The sums carry at most n roundings of the perimeter, so an edge shorter than that rounding can lose its share.

The public case counts two point reads per edge. A comparison with independently summed lengths on edges of very different size is missing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The caller owns the chart, and every phase of one request reads it. `exterior` builds one chart for its 64 samples. A changed point invalidates all lengths after it, and a new chart replaces them. The lengths depend on the points alone, so an undone edit gives the former bits.

The public case rebuilds the chart after an edit and its undo and compares the samples. The focused local check passed.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.exterior

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A closed ring is rotated to start at its point farthest from the mean of 64 samples taken evenly along it. A slit is walked both ways, so its two ends occur twice in the ring. The start is therefore the farthest point that occurs once, or the farthest of all where every point is repeated.

[AutoMovieGeometryContourLoftCurves64.exterior](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [exterior](../../../src/internal/loft/engineContourLoftCurves64/exterior.ts). [tessellateContourStrip64](../../../src/internal/curve/engineCurve/tessellateContourStrip64.ts) places the seam of a strip with it, for plain rings and for walks along branch slits alike. Repetition is read from the coordinates, so no caller has to name a slit.

The first three cases cover rings without a slit. The fourth has a slit whose end lies farthest, and in the last every point is repeated. The focused local check passed.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#indexes, samples, centres, partitions, tessellates and orients closed contours across scales`

`src/internal/loft/engineContourLoftCurves64/exterior.test.ts#rotates the list to start at the point farthest from the arc-length centroid`

`src/internal/loft/engineContourLoftCurves64/exterior.test.ts#keeps the order when the first point is already the farthest`

`src/internal/loft/engineContourLoftCurves64/exterior.test.ts#starts off a slit although an end of it lies farthest`

`src/internal/loft/engineContourLoftCurves64/exterior.test.ts#starts at the farthest point of all where every point is repeated`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation needs one order of the points. It builds no mesh and sums no mass.
- Shape construction: Reviewed and applied. The rotation keeps every point record and every edge.
- Spatial queries: Reviewed and applied. n distances and one scan find the start. Sorting the points would add comparisons without changing the first greatest distance. Occurrences are counted only if the farthest point is itself repeated.
- Coupling: Reviewed and rejected. The centre is computed before the distances and depends on nothing after it.
- Numerical decisions: Reviewed and rejected. No sign is decided. Equal distances keep the first point.
- Approximation: Reviewed and applied. The 64 samples only choose the place that distances are measured from. A different centre can choose another start but cannot make a repeated point count once.

A point that occurs once is off a slit whose ends are both repeated in the list. The operation does not promise that the point lies on the convex hull. The public case bounds the point reads at 4n + 128. The source takes one copy, two reads per measured edge and the closing slices of its own copy, which stays within that bound.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One chart, one centre and one list of distances serve the call and are dropped with it. The strip asks once per ring. The seam depends on every point, so any edit needs a new call, and an undone edit gives the former order.

No case edits a point and restores it.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.hasArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A point list spans a plane when some point lies off the line through the first two different points. The plane can stand at any angle.

[AutoMovieGeometryContourLoftCurves64.hasArea](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [hasArea](../../../src/internal/loft/engineContourLoftCurves64/hasArea.ts). [tessellateContourStrip64](../../../src/internal/curve/engineCurve/tessellateContourStrip64.ts) refuses collapsed rings with it, and [refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts) finds controls that lie on their chord. [emitSupportLoft64](../../../src/internal/loft/emitSupportLoft64.ts) checks sections and triangles. [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) and [restoreContourArea](../../../src/internal/loft/engineContourLoftCurves64/restoreContourArea.ts) decide whether knots need more pieces.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#keeps the area decision on the input grid when the cross product leaves range`

`src/internal/loft/engineContourLoftCurves64/hasArea.test.ts#rejects fewer than three points, one repeated point and a line`

`src/internal/loft/engineContourLoftCurves64/hasArea.test.ts#measures the line from the first point that differs from the origin`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller needs one boolean. No area, normal or mass is computed.
- Shape construction: Reviewed and rejected. No face is built.
- Spatial queries: Reviewed and applied. The scan stops at the first point off the line. Testing every triple of n points would be cubic.
- Coupling: Reviewed and rejected. One fixed line serves every later point.
- Numerical decisions: Reviewed and applied. Up to three projected orientation signs decide each point, for at most 3(n − 2) signs. [orient2d](../../../src/internal/binary64/orient2d.ts) returns each sign exactly, and three points are on a line only if all three projections are.
- Approximation: Reviewed and rejected. The answer is exact for the given coordinates. It says nothing about whether a ring crosses itself or encloses a signed area.

The public case checks a triangle one representable step off a line at three scales. A comparison with independent integer determinants on oblique planes is missing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The operation holds nothing between calls. [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) returns its decision together with the knots, and [sampleContourRing64](../../../src/internal/curve/engineCurve/sampleContourRing64.ts) reads that decision and does not scan the starts again. The strip asks once for each of its two walks, which slits and refinements can have changed since the rings were sampled.

A moved point needs a new decision, and its undo repeats the same signs. No case counts the scans of one ring, and none moves a point onto the line and restores it.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.partition

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A cubic leaf is halved until each piece stays within the chord tolerance. The measure is the curve and not its control net. A loop that moves although its ends meet is halved again, because its chord has no length.

[AutoMovieGeometryContourLoftCurves64.partition](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [partition](../../../src/internal/loft/engineContourLoftCurves64/partition.ts), which asks [keepsChord](../../../src/internal/loft/engineContourLoftCurves64/keepsChord.ts). [refineContourInteractions64](../../../src/internal/curve/engineCurve/refineContourInteractions64.ts) uses the pieces to part crossing chords, [splitContourLeaf64](../../../src/internal/curve/engineCurve/splitContourLeaf64.ts) to insert a slit and [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) to draw a contour.

The operation throws for a tolerance that is not positive and finite, an empty interval, unresolved half paths, an exhausted leaf budget, depth 30 or an interval without a representable middle.

The focused local check passed.

`src/internal/loft/engineContourLoftCurves64/partition.test.ts#halves a leaf until each half is flat, recording the half paths`

`src/internal/loft/engineContourLoftCurves64/partition.test.ts#refuses a nonpositive tolerance, an empty interval and unresolved paths`

`src/internal/loft/engineContourLoftCurves64/partition.test.ts#distinguishes exact leaf budget L vs L-1, numeric depth limit, unresolved phase midpoint, and reversing rim (#8181)`

`src/internal/loft/engineContourLoftCurves64/partition.test.ts#keeps a leaf whose controls leave the tolerance while its curve does not`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation returns pieces of one curve. It builds no mesh and sums no mass.
- Shape construction: Reviewed and applied. L pieces take L − 1 halvings and at most 2L − 1 flatness tests. A uniform division to the greatest depth D would need 2^D pieces.
- Spatial queries: Reviewed and applied. The foot on the chord is clamped to its ends, so a control beyond an end is measured from that end. The second control is skipped where the first already fails.
- Coupling: Reviewed and applied. Both halves draw on one leaf budget, so the total work is bounded before the recursion starts.
- Numerical decisions: Reviewed and applied. [encloseSegmentDistance64](../../../src/internal/loft/engineContourLoftCurves64/encloseSegmentDistance64.ts) takes lengths from an end of the chord, so their rounding follows the size of the piece and not its place. Each test takes at most five square roots, one for the chord and two for each control, and no big integer. The former measure rounded an exact closest point near the threshold. The rounding allowance is added before the comparison, so a doubtful piece is halved.
- Approximation: Reviewed and applied. The distance to a segment is convex, and the weights of the two inner controls add up to at most 3/4. The curve therefore stays within three quarters of the larger control distance. Asking the controls themselves to stay within the tolerance would halve pieces that already comply.

The allowance of 64 roundings covers the fewer than 40 that were counted in the source. The tolerance holds for each piece as it is returned. Halving moves the controls of a piece off the source by at most 90ε of the largest coordinate, as stated for `controls`, and the test does not include that part.

[encloseChordDistance64](../../../src/internal/curve/engineCurve/encloseChordDistance64.ts) takes the same distance for the order in which interacting leaves are split, so both decisions share one law and one allowance.

These cases cover the measure and passed locally.

- `src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#compares chord distance before rounding the projected point` takes tolerances one part in 10^12 below and above three quarters of 16/√160 mm, at the origin and at 2^54 mm.
- `src/internal/loft/engineContourLoftCurves64/partition.test.ts#keeps a leaf whose controls leave the tolerance while its curve does not` samples the height of a curve whose controls stand 1 mm off the chord. It reaches 0.75 mm, and the leaf stays whole from 0.751 mm on.
- `src/internal/loft/engineContourLoftCurves64/partition.test.ts#short-circuits second chord distance on failing control and skips constant check on noncollapsed chord` bounds the reads of the second control.
- `src/internal/loft/engineContourLoftCurves64/encloseSegmentDistance64.test.ts#encloses exact distances beside a turned segment and beyond both ends` compares the enclosure with whole distances from 2^-1000 to 2^1000 mm.

The dense public samples check the error of the pieces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each half inherits its net, so no piece is rebuilt from its source during the recursion. A compact source is rebuilt once before it, and the returned pieces carry their nets. The source leaf stays unchanged. A changed control or tolerance needs a new partition, and its undo repeats the same halvings.

No case compares the ordered pieces after a tolerance is changed and restored.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A chart gives a number of evenly spaced points from an offset. Whole turns are removed from the offset before the steps are added, so a large offset does not swallow a step.

[AutoMovieGeometryContourLoftCurves64.sample](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [sample](../../../src/internal/loft/engineContourLoftCurves64/sample.ts). [exterior](../../../src/internal/loft/engineContourLoftCurves64/exterior.ts) takes 64 points along any ring with it, so that crowded points do not pull the centre of a strip's ring. The sampler reads the chart only and knows no contour or model.

The operation throws a `RangeError` for a count that is no array length and for an infinite offset. The focused local check passed.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#rejects impossible sample sizes and phases before reading a contour`

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#bounds binary-search at, O(n+count) monotonic sample sweep, early-exit hasArea, adaptive partition/tessellate residuals and edit/undo parity`

`src/internal/loft/engineContourLoftCurves64/sample.test.ts#shifts every phase by the offset`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The operation returns the asked points. A count of zero reads nothing from the chart.
- Shape construction: Reviewed and applied. Each point is interpolated on a stored edge.
- Spatial queries: Reviewed and applied. One bisection finds the first edge, and a cursor that only advances finds the rest. For q samples of n points this takes at most 3q + n + ⌈log₂n⌉ + 4 prefix reads. The public control takes q separate bisections and exceeds that bound.
- Coupling: Reviewed and applied. All samples share one length and one offset, which orders their edges. The cursor returns to the start at the one place where the phase wraps.
- Numerical decisions: Reviewed and rejected. No sign is decided. The order of phases is compared directly.
- Approximation: Reviewed and rejected. The samples are even along the polygon. They do not bound the shape of a smooth source.

The public case compares every sample with its own phase probe by its bits. The focused local check passed.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The cursor lives for one call. Another count or offset reuses the chart without preparing it again. A changed point needs a new chart. The public case compares the samples before an edit and after its undo. The focused local check passed.

- satisfied: true

# src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts#AutoMovieGeometryContourLoftCurves64.tessellate

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A closed, connected cubic contour becomes a ring of knots with their phases and source restrictions. Spans that do not move are left out unless nothing moves. A ring whose knots fall on one line gets more knots while its controls still leave the line. No two neighbouring knots of a ring that spans a plane share a place.

[AutoMovieGeometryContourLoftCurves64.tessellate](../../../src/geometry/loft/AutoMovieGeometryContourLoftCurves64.ts) calls [tessellate](../../../src/internal/loft/engineContourLoftCurves64/tessellate.ts), which returns the knots of [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts). That function does the whole calculation. [sampleContourRing64](../../../src/internal/curve/engineCurve/sampleContourRing64.ts) calls it for every loop of every section of a contour loft and also reads whether the knots span a plane. The public operation returns the ring without that decision.

The operation throws for an open contour, a gap between spans, a tolerance that is not positive and finite and an exhausted leaf budget, depth or phase. The ring sampler turns each of them into an unsupported ring.

The focused local check passed.

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#forwards exact leaf subdivision budget L vs L-1 and separates geometric zero-area hull from budget exhaustion (#8181)`

`src/geometry/loft/AutoMovieGeometryContourLoftCurves64.test.ts#keeps a curved boundary within its chord budget without subdividing straight spans`

`src/internal/loft/engineContourLoftCurves64/tessellate.test.ts#splits a span off the knots' line until the knots span an area`

`src/internal/loft/engineContourLoftCurves64/tessellate.test.ts#refuses an open contour, a nonpositive tolerance and a span gap`

`src/internal/loft/engineContourLoftCurves64/tessellateContour64.test.ts#tells whether the knots span a plane`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The caller needs a ring of points with their sources. No face and no mass is computed.
- Shape construction: Reviewed and applied. A straight span keeps one piece and a curved span as many as its tolerance needs. The public arch case needs at most n + 3 knots where a uniform grid of n pieces per span needs 4n.
- Spatial queries: Reviewed and rejected. The spans are already ordered. Contact between rings is searched by the consumer.
- Coupling: Reviewed and applied. All spans share one leaf budget, and a repair reserves room for both halves before it splits.
- Numerical decisions: Reviewed and applied. Whether the knots span a plane is decided by exact signs. [restoreContourArea](../../../src/internal/loft/engineContourLoftCurves64/restoreContourArea.ts) passes each leaf once and tests only the starts that a split adds, because every other start already lies on the line.
- Approximation: Reviewed and applied. Every piece meets the chord tolerance through `partition`, also after a repair. Points and phases at span ends are kept exactly.

[partition](../../../src/internal/loft/engineContourLoftCurves64/partition.ts) splits any moving leaf with coincident ends. After [keepMovingLeaves](../../../src/internal/loft/engineContourLoftCurves64/keepMovingLeaves.ts) removes constant leaves, either one constant leaf remains or the first chord defines the line. Area restoration can therefore start without mapping all leaves to their starts. A leaf whose controls lie on the line cannot leave it by a split, so the search continues from the split leaf.

`src/internal/loft/engineContourLoftCurves64/restoreContourArea.test.ts#visits the straight prefix once when only the last span leaves its line` closes 32 or 64 straight leaves with an S curve whose midpoint is still on the line. The previous scan took 65 reads of the 32 straight leaves. Both sizes passed locally with at most one read per straight leaf plus one to establish the line. The first quarter of the return span supplies the same off-line knot after two splits.

Measuring the curve instead of its net can reduce the knot count and change identifiers derived from phases. `src/internal/loft/engineContourLoftCurves64/tessellateContour64.test.ts#drops a half that rounds to one place during area restoration` checks the remaining phases and positions after a half collapses at adjacent binary64 coordinates. `src/internal/loft/engineContourLoftCurves64/tessellateContour64.test.ts#restores the area of one closed span and rebuilds each compact net bit for bit` checks the knot order, exact three-leaf budget and reconstructed nets. Both passed locally. The effect on production identifiers remains unmeasured.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Leaves keep their nets while they are refined, and each returned knot carries its leaf with that net. A consumer that measures or splits a leaf reads it without a rebuild. The knots own their points, so a moved knot leaves its net alone. The decision about the plane is returned with the knots and is taken once.

[assertCurve64](../../../src/internal/curve/engineCurve/assertCurve64.ts) adds the phase widths while it admits the contour. [tessellateContour64](../../../src/internal/loft/engineContourLoftCurves64/tessellateContour64.ts) returns that sum as the `period` of [IContourTessellation64](../../../src/internal/loft/engineContourLoftCurves64/IContourTessellation64.ts), so a consumer needs no addition of its own. The knots cannot supply it, because a last span that does not move has none. The tessellation itself still advances a running phase, which gives each span its start.

`src/internal/loft/engineContourLoftCurves64/tessellateContour64.test.ts#counts the phase of a last span that stays in one place` compares `period` with uneven widths. `src/internal/loft/engineContourLoftCurves64/tessellate.test.ts#tags each flat span's start with its phase, restriction and net` reads the net of a knot and moves the knot. The focused local check passed.

A changed span or tolerance needs a new ring, and its undo repeats the same refinement. No case counts the rebuilds of a later refinement or compares the ring after a control is changed and restored. The four focused cases of `src/internal/curve/engineCurve/sampleContourRing64.test.ts` passed for a square, circles, a collapsed ring and a refused curve.

- satisfied: true

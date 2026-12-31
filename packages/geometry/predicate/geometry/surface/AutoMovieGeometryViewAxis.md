# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.horizontal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[horizontal.ts](../../../src/internal/surface-frame/engineViewAxis/horizontal.ts) returns the level plane at a height, with chart axes along positive X and Z. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it for every level construction axis without an origin path. Its answer places the sections of a drawn loft and the seams of a part, whatever their outlines are.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The reader computes one plane per station. No outline is prepared, where `level` would prepare up to two for the same planes.
- Shape construction: Reviewed, nothing to apply. A frame has no faces.
- Spatial queries: Reviewed, nothing to apply. The station is the height, so there is nothing to search.
- Coupling: Reviewed and applied. The axes are constant, so only the height varies and nothing is solved.
- Numerical decisions: Reviewed and applied. The constant axes are exactly unit and square, so [fixedAxis.ts](../../../src/internal/surface-frame/engineViewAxis/fixedAxis.ts) takes them without the admission that `straight` performs.
- Approximation: Reviewed, nothing to apply. The height is multiplied by one and added to zero, so it is exact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One cross product is prepared. Every station gets new tuples, so an edited frame cannot change the next reading. There is no input to edit.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.jointed

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[jointed.ts](../../../src/internal/surface-frame/engineViewAxis/jointed.ts) prepares a path of straight segments and corner turns and squares the authored up direction to the first segment. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it for every jointed construction axis, with or without the roll of [rollViewAxis.ts](../../../src/internal/view-loft-inputs/rollViewAxis.ts).

A zero up direction is reported together with the faults of the path. Whether it lies along the first segment can only be judged on an admitted path. When the path fails, the declared roll's own faults from [findViewRollFaults.ts](../../../src/internal/view-loft-inputs/findViewRollFaults.ts) are reported too.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One path preparation and one projection serve all stations. A refused path stops before the projection. The ends of the turns are listed only when a drawing asks for the marks of the axis.
- Shape construction: Reviewed, nothing to apply. The axis returns frames and builds no faces.
- Spatial queries: Reviewed and applied in `AutoMovieGeometryViewJointedPath.create`, which finds a turn by station order.
- Coupling: Reviewed and applied. The chart is carried by the turns themselves, so no separate transport is solved. A roll prepares its final sine and cosine once instead of at every station past its end.
- Numerical decisions: Reviewed, no exact predicate applies. A projection of at most 1e-9 of the direction's length is refused, because rounding would then decide the chart angle.
- Approximation: Reviewed. Orientation has no fitted part. The truncation of a position inside a turn is below 1e-13 of the length read, as shown for `AutoMovieGeometryViewJointedPath.integrate`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reader owns copies of the starting basis and of the turns, and all stations use them. [prepareLoftAxes.ts](../../../src/internal/part-model/prepareLoftAxes.ts) prepares a seamed loft's axis once for one request. An edited centre, half length or direction needs a new axis.

`src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#reuses prepared level, minimal, jointed and straight axes across probes without rereading inputs and preserves edit/undo parity` counts input reads and compares a repeated preparation. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.level

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[level.ts](../../../src/internal/surface-frame/engineViewAxis/level.ts) keeps every plane level while its origin follows two outlines of the height. The outlines keep their jets, range and parameter, as the construction axis declares them. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it for every level axis with an origin path. The parallel axis shares the same reader, [prepareOriginAxis.ts](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts).

Both outlines are judged, and each finding names the path of its coordinate. [findOriginStationFaults.ts](../../../src/internal/solid-construction/findOriginStationFaults.ts) adds the section stations that lie outside an outline's parameter, so no section reads a plane that does not exist.

`src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#marks where a level origin turns back, where a curve has its knots and where a jointed path starts and ends a turn` requires the origin to only rise or only fall between two marks. An outline can do so and still meet its chord at every place that a drawing compares. The axis therefore takes the drawn range and its deviation, and [findHiddenBends.ts](../../../src/internal/curve/engineViewOutline/findHiddenBends.ts) adds the marks that keep such a bend in sight. `src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws a drift that only rises and yet meets its chord at both quarters and the middle`, `src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws an origin over an angle that meets its chord at both quarters and the middle` and `src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws an origin over a root beside sections that change` compare lofts with their walls drawn from their ends alone. `src/internal/surface-frame/engineViewAxis/level.test.ts#keeps the authored jets of an origin outline` compares an eased origin with its closed form.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A frame reads one value from each distinct outline and no derivative. The marks of the outlines are solved only when a drawing asks for them.
- Shape construction: Reviewed, nothing to apply. The axis returns frames.
- Spatial queries: Reviewed and applied. Each distinct outline finds its span by one binary search, in at most log2(n) + 1 comparisons for n knots. Two outlines have knots of their own, so one search cannot answer for both.
- Coupling: Reviewed and applied. An outline shared by both coordinates is prepared and read once, where separate coordinates would do both twice. The height enters without an outline.
- Numerical decisions: Reviewed, no exact predicate applies. Overflowing outline coefficients are refused.
- Approximation: Reviewed and applied. The declared outline is itself the polynomial that is evaluated. Its marks bound what a drawing cannot see, as shown for `AutoMovieGeometryViewParallelAxis.create`, whose origin reader the axis shares.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each distinct outline is prepared once from copied knots, and all stations reuse it. A new knot, jet, range or parameter needs a new axis, and a restored one gives the values of a fresh calculation. `src/geometry/loft/IAutoMovieViewAxis.test.ts#IAxis.at avoids derivative work, reuses prepared axis tables, and preserves edit/undo parity` requires one read of each knot and compares an edit with its undo. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.minimal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[minimal.ts](../../../src/internal/surface-frame/engineViewAxis/minimal.ts) carries a first chart direction along a natural cubic spline with minimal rotation. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it for every curved construction axis, for sections of any profile.

[admitCurvedPath.ts](../../../src/internal/surface-frame/engineViewAxis/admitCurvedPath.ts) returns one finding for each broken premise: a nonpositive step, a zero direction, fewer than two knots or a station that does not increase. A direction along the first tangent and a tangent that vanishes or reverses are refused too. No premise throws. The axis also names its knots as marks, because only between two knots does the curve follow one cubic.

`src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#verifies straight, horizontal, level, jointed, runs, minimal and normal across scales, axes and refusals` requires the findings of three independent faults in order. `src/internal/surface-frame/engineViewAxis/minimal.test.ts#refuses a first direction along the curve and a curve that turns back on itself` covers the other two refusals. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Preparation fits three splines and carries one direction. A frame samples the curve once and carries the direction over one partial step.
- Shape construction: Reviewed, nothing to apply. The axis returns frames.
- Spatial queries: Reviewed and applied. One span serves all three coordinates. A second binary search over the prepared nodes finds the start of the last partial step. Without the nodes, a read would carry the direction from the first knot over every step before its station.
- Coupling: Reviewed and applied. Each node depends on the one before it, so the transport runs once in order. Pieces end at the knots, so each lies on one cubic. A sample finds the slope of its span once for the point and both derivatives, and it serves the bound and the transport.
- Numerical decisions: Reviewed, no exact predicate applies. A piece that cannot be divided further without a proved regular tangent is refused.
- Approximation: Reviewed and applied. [boundReflectionTwist.ts](../../../src/internal/surface-frame/engineViewAxis/boundReflectionTwist.ts) bounds the twist of one double reflection at every station inside its piece. A piece is divided until its bound fits its share by length of the 0.05 degrees in [TRANSPORT_TWIST.ts](../../../src/internal/surface-frame/engineViewAxis/TRANSPORT_TWIST.ts). The sum therefore stays within a tenth of the rotation limit. A section's rim at distance r from the origin moves by less than 0.0009 r.

Every sampled station becomes a node, so no sample is wasted. The bound is zero for a planar axis, which is never divided beyond the authored step. It falls with the fourth power of a piece's length while the share falls linearly, so one division lowers their ratio about eightfold on a smooth piece.

The bound was derived by hand and does not include the rounding of the reflections. `src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#divides the pieces of a twisting curve until its chart keeps the budget and leaves a flat one whole` compares one twisting curve with a march of far shorter steps and counts the pieces of a planar one. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One node table belongs to the copied knots, first direction and step. Reads use its points, tangents and directions and write nothing. An edit of any input needs a new axis.

`src/internal/surface-frame/engineViewAxis/minimal.test.ts#hoists spline and transport preparation out of returned at() and jet() methods with zero knot reads per query` requires that no read touches a knot. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.normal

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[normal.ts](../../../src/internal/surface-frame/engineViewAxis/normal.ts) returns the direction in which stations advance, the cross product of `v` and `u`. It reads any section frame and knows nothing of the axis that made it.

[fixedAxis.ts](../../../src/internal/surface-frame/engineViewAxis/fixedAxis.ts) moves its plane along this direction and gives it as the origin's rate. It serves every declared straight axis, whatever its origin and tilt, and the level axis without an origin path. Archetypes and authored lofts declare both kinds, and [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) prepares them for drawings and seams.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One cross product reads two triples and ignores the origin.
- Shape construction: Reviewed, nothing to apply. No face is made.
- Spatial queries: Reviewed, nothing to apply. Both vectors are given.
- Coupling: Reviewed, nothing to solve. The result is unit for a unit and square basis, so no length is computed.
- Numerical decisions: Reviewed, no exact predicate applies. The order of the factors fixes the orientation.
- Approximation: Reviewed, nothing to fit.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps nothing. A fixed axis calls it once and reads the result at every station. An edited and restored basis gives the same bits.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.runs

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[runs.ts](../../../src/internal/surface-frame/engineViewAxis/runs.ts) gives the straight part of each segment that its neighbouring turns leave, with its stations. A caller can place a site given as a distance along a segment.

[jointed.ts](../../../src/internal/surface-frame/engineViewAxis/jointed.ts) names the ends of the runs that border a turn as marks of its axis, through the same [placeRuns.ts](../../../src/internal/surface-frame/engineViewAxis/placeRuns.ts). [mergeAxisMarks.ts](../../../src/internal/view-loft-inputs/mergeAxisMarks.ts) adds the marks to the stations of a loft's wall, so that a turn between two sections is drawn. [prepareLoftForm.ts](../../../src/internal/section-form/prepareLoftForm.ts) requests them for every loft and [meshLoftWithSeam.ts](../../../src/internal/part-model/meshLoftWithSeam.ts) for lofts that a seam joins, whatever their path and profile are.

`src/internal/view-loft-inputs/mergeAxisMarks.test.ts#gives a loft a section plane at both ends of a turn between its two sections` covers a turn that no section marks. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One path preparation yields one record per segment. No frame reader is built.
- Shape construction: Reviewed, nothing to apply. The records precede any section.
- Spatial queries: Reviewed, nothing to apply. A segment's index names its two turns.
- Coupling: Reviewed and applied. `AutoMovieGeometryViewJointedPath.prepare` refuses turns that use up or overrun a segment, so every run has a positive length.
- Numerical decisions: Reviewed, no exact predicate applies. Refusals of the path are returned unchanged.
- Approximation: Reviewed. The length that a turn takes comes from the complete series, whose truncation is at rounding level.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The path is prepared once per call, and the records hold no other state. A jointed axis needs its frames and its runs. It places the runs on the path that it has already prepared, so no second preparation happens there.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewAxis.ts#AutoMovieGeometryViewAxis.straight

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[straight.ts](../../../src/internal/surface-frame/engineViewAxis/straight.ts) moves a plane along its own normal. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it for every straight construction axis, for any profile.

[admitChartDirections.ts](../../../src/internal/surface-frame/engineViewAxis/admitChartDirections.ts) refuses directions that are not unit and square, as the axis declaration promises. The parallel axis shares that judgement.

`src/geometry/surface/AutoMovieGeometryViewAxis.test.ts#a prepared straight frame keeps its basis, origin and normal together` edits the caller's inputs after the preparation. `src/internal/surface-frame/engineViewAxis/straight.test.ts#refuses chart directions that are not unit or not square` covers the refusal. The focused local run passes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One cross product is prepared, and a frame costs three products and three sums. A frame that finds its normal again would add a cross product at every station.
- Shape construction: Reviewed, nothing to apply. A translation needs no faces.
- Spatial queries: Reviewed, nothing to apply. The station names the plane.
- Coupling: Reviewed and applied. Only the origin changes with the station, so nothing is solved.
- Numerical decisions: Reviewed and applied. The two lengths and the product must agree with a unit and square basis within 64 binary64 roundings, which leaves room for directions normalized by a caller. The largest admitted error, about 1.4e-14, is far below every tolerance. No exact predicate applies.
- Approximation: Reviewed, nothing to fit. The linear law is evaluated directly.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The axis copies its three inputs once and returns new tuples. All stations use one prepared normal. An edited input needs a new axis, and a restored one gives the same bits.

- satisfied: true

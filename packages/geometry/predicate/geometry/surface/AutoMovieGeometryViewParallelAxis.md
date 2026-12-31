# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.create

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[create.ts](../../../src/internal/surface-frame/engineViewParallelAxis/create.ts) admits two fixed chart directions, and [prepareOriginAxis.ts](../../../src/internal/surface-frame/engineViewParallelAxis/prepareOriginAxis.ts) moves the plane along three outlines of the station. The planes ignore the direction of that path. [from.ts](../../../src/internal/surface-frame/engineViewParallelAxis/from.ts) calls it for every parallel construction axis, and the level axis shares the reader.

Askew directions and every refused outline are reported together. A finding of an outline names the path of its coordinate, and every warning is kept.

The axis also names the marks at which a drawing between two stations needs a plane for a given deviation: knots, turning points and the places that keep a bend from hiding. [mergeAxisMarks.ts](../../../src/internal/view-loft-inputs/mergeAxisMarks.ts) asks for them with the range of a wall. `src/internal/view-loft-inputs/mergeAxisMarks.test.ts#draws an origin whose three coordinates all bend and which meets its chord at every probe` compares such a loft with its wall drawn from its ends alone.

A station outside an outline's parameter has no plane. The value reader throws with the violated pole or interval, and the jet reader returns null. [findOriginStationFaults.ts](../../../src/internal/solid-construction/findOriginStationFaults.ts) turns that case into findings before any read. [prepareLoftForm.ts](../../../src/internal/section-form/prepareLoftForm.ts) and [prepareLoftAxes.ts](../../../src/internal/part-model/prepareLoftAxes.ts) pass the stations of every section.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A frame reads one value from each distinct outline and no derivative. The marks of the outlines are solved only when a drawing asks for them.
- Shape construction: Reviewed, nothing to apply. The axes are fixed, so no transport table or face is made.
- Spatial queries: Reviewed and applied. Each distinct outline finds its span by one binary search, in at most log2(n) + 1 comparisons for n knots.
- Coupling: Reviewed and applied. One outline shared by three coordinates is prepared, mapped and read once. Three separate coordinates would do so three times. Outlines that share a parameter convert the station once.
- Numerical decisions: Reviewed and applied. The directions must be unit and square within 64 binary64 roundings. No exact predicate applies.
- Approximation: Reviewed and applied. The outlines' own polynomials are evaluated. Only the marks carry a bound, for the drawing that compares a stretch of a wall with its chord at its quarters and middle.

The planes keep their directions, so a line of a wall is the origin plus a cubic of the station between two sections. [findHiddenBends.ts](../../../src/internal/curve/engineViewOutline/findHiddenBends.ts) parts each distinct outline until the cubic of the station through both ends and both quarters of any stretch misses it by at most a third of the deviation. The section's cubic adds nothing to that miss. If both quarters keep to the chord by the deviation, that cubic keeps to it by 4/3 of the deviation. Three coordinates add at most √3 / 3 of it, so the line misses its chord by less than twice the deviation. [prepareLoftForm.ts](../../../src/internal/section-form/prepareLoftForm.ts) and [meshLoftWithSeam.ts](../../../src/internal/part-model/meshLoftWithSeam.ts) draw with half of the stated limit.

- The bound holds over the station, a root and an angle, for sections that change and for one, two or three coordinates that bend.
- It covers the distance from the line through both ends, for stretches that the division accepts by its probes. The division stops at 256 parts of a stretch.
- It does not cover a roll, whose planes turn between the marks of its start and end.

`src/internal/curve/engineViewOutline/findHiddenBends.test.ts` compares ten outlines over the station, a root and an angle with the cubic through four places, in whole stretches and in parts of them, at two limits. Each outline exceeds the limit without the stations.

No case counts the reads of an outline that several coordinates share.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The axis owns copied directions and prepared outlines, and all stations reuse them. An edited outline needs a new axis. `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#create reads source knots once, reuses prepared curves across probes, and preserves edit/undo parity` counts source reads and compares an undo. The focused local run passes.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.from

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[from.ts](../../../src/internal/surface-frame/engineViewParallelAxis/from.ts) prepares a parallel axis from its declaration in metres and keeps a copy of that declaration. [frameConstructionViews.ts](../../../src/internal/solid-construction/frameConstructionViews.ts) calls it for every loft on such an axis. Findings and warnings of the preparation are returned unchanged.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The declaration is copied once and converted once.
- Shape construction: Reviewed, nothing to apply. No face is made.
- Spatial queries: Reviewed, nothing to apply. Each coordinate is named.
- Coupling: Reviewed and applied. [scaleOrigin.ts](../../../src/internal/surface-frame/engineViewParallelAxis/scaleOrigin.ts) converts an outline that several coordinates share once and keeps it shared. `create` therefore prepares one outline where separate conversion would leave it three.
- Numerical decisions: Reviewed, no exact predicate applies. The directions have no unit and are not scaled.
- Approximation: Reviewed, nothing to fit. The factor 1000 is exact and each product is rounded once.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The copied declaration serves `source`, and the prepared outlines serve the stations. An edit of the caller's declaration, its nested jets and range included, cannot reach either. `src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#from converts metres to millimetres once and source returns isolated copies` covers the units and the copy.

- satisfied: true

# src/geometry/surface/AutoMovieGeometryViewParallelAxis.ts#AutoMovieGeometryViewParallelAxis.source

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[source.ts](../../../src/internal/surface-frame/engineViewParallelAxis/source.ts) returns a copy of the declaration that `from` kept, and null for any other axis. The input is a prepared axis, and the result is the declaration in metres that it was prepared from. Its curves are in millimetres and already interpolated, so they could not give that declaration back. Geometry owns the preparation and therefore also its way back. Passing the copy to `from` prepares an equal axis, for any origin path and any two square directions.

`src/geometry/surface/AutoMovieGeometryViewParallelAxis.test.ts#from converts metres to millimetres once and source returns isolated copies` requires a copy that an edit cannot carry back into the axis, and `src/geometry/surface/AutoMovieGeometryViewAxisJet.test.ts#builds fixed frame jets, reparameterizes by coordinate and copies parallel axis declarations across scales` requires null for an axis without a declaration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An axis without a declaration costs one read. Otherwise only the declaration is copied.
- Shape construction: Reviewed, nothing to apply. The authored knots are returned, not sampled ones.
- Spatial queries: Reviewed, nothing to apply.
- Coupling: Reviewed and applied. Outlines that coordinates share are copied once and stay shared in the copy.
- Numerical decisions: Reviewed, nothing to decide. The unit factor leaves every number unchanged.
- Approximation: Reviewed and rejected. Fitting sampled origins would change the declaration.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every call returns new records, so an edit of one cannot reach the axis or a later copy. A direct copy needs no preparation.

- satisfied: true

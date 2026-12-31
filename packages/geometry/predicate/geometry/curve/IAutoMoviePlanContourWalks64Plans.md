# src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts#IAutoMoviePlanContourWalks64Plans.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

Several rings of one slice are joined into one closed walk by slits, and the owner is told of every point that a slit inserts. [planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts) takes any rings with an id and points. Joining contours so that one strip can cover them is part of lofting, which Geometry owns.

Each join chooses the first closest segment pair between the walk so far and the next ring. This applies to outlines with holes and to separate outlines. The callbacks identify each point, name its ring and handle an insertion. In [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts), the owner refines a generating edge and rejects a cut inside an artificial bridge. An exception propagates without publishing a walk for that selection. Earlier changes to the rings remain.

[Line 174](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#L174) joins an L with two holes and three separate polygons, and compares the area of each walk with that of its rings. [Line 48](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#L48) counts the reads and insertions of a repeated selection.

`src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#one walk through three rings keeps the area of a pierced plate and of separate islands`

`src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#prepare skips singletons and duplicate selections, avoids premature resolve lock, and resolves singletons directly`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A new selection of k rings takes k − 1 joins and k − 2 intermediate expansions for k ≥ 2. A repeated selection and a singleton take neither. Each expansion scans the walk and indexes each participating ring at most once. No mesh or mass is built.
- Shape construction: Applied. [join](../../../src/internal/loft/engineContourSlit64/join.ts) copies the open sequence before reporting an interior foot. The callback may move this point and insert it with other knots in the source ring. The walk holds the same point at both ends of the cut. The three-ring case failed with 20 points instead of 19 when the copy followed the insertion. It passed unchanged after the order was corrected.
- Spatial queries: Reviewed. [The slit operation](../../../src/geometry/surface/AutoMovieGeometryContourSlit64.ts) selects the closest pair in walk order, including edges that previous joins introduced.
- Coupling: Applied. Before another join in the same selection, the planner expands the walk with fresh indices so the callback sees adjacent endpoints on a refined ring. The [further slit case](../../../src/internal/curve/engineCurve/planContourWalks64.test.ts) passed for cuts on either side of the first foot. Other selections can still refine shared rings. Only resolution closes preparation and retains the final expansion.
- Numerical decisions: Not applicable. The selection is compared by ids in their order. No coordinate is read here.
- Approximation: None is made here. The walk holds the points of the rings themselves and the inserted ones.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The planner keeps each joined walk under the ids of its rings in order, so a selection that two neighbouring strips share is cut once and both strips meet at the same points. The other order is another walk and is joined separately. Two selections that begin alike each join their common part, since the first can have refined its rings by then. The planner belongs to one loft. An edited ring needs a new planner.

- satisfied: true

# src/geometry/curve/IAutoMoviePlanContourWalks64Plans.ts#IAutoMoviePlanContourWalks64Plans.resolve

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A single ring gives its own points, and a prepared selection gives its walk with every point that was inserted since. [planContourWalks64](../../../src/internal/curve/engineCurve/planContourWalks64.ts) throws for a selection that was not prepared. The closed walk is a shape result that a strip or any other reader of a single outline can use.

The operation follows the order of each ring and reads no coordinate. It thus holds for rings of any form, number of points and later refinement. [generateContourLoft64](../../../src/internal/curve/engineCurve/generateContourLoft64.ts) resolves both sides of a strip with it, where neighbouring strips may have refined the same ring.

[Line 174](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#L174) resolves an L with two holes and three separate polygons, whose walks must keep the area and every point of their rings. [Line 110](../../../src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#L110) refines two rings after the preparation and resolves their walk twice.

`src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#one walk through three rings keeps the area of a pierced plate and of separate islands`

`src/geometry/curve/IAutoMoviePlanContourWalks64Plans.test.ts#resolve expands refined rings using cached per-ring identity maps and matches fresh parity across edit/undo`

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A single ring costs nothing. A walk is expanded once, in one pass over its points and the points inserted between them. No mesh or mass is requested or built.
- Shape construction: Applied. Every point of the result is an existing one, so two strips that share a ring meet without a gap.
- Spatial queries: Applied. A table from identity to place finds the ends of an edge in one step, where a scan of the ring would read all its points for each edge.
- Coupling: Applied. Points are inserted only between two that belong to the same ring. A step from one ring to another is a slit and stays as it is.
- Numerical decisions: Not applicable. Identities are compared as text, and a missing one throws. No coordinate is read.
- Approximation: None is made. Points are passed on by reference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The first resolution of a singleton or prepared selection closes preparation. Each resolved walk then shares its ring indices with later resolutions and keeps its expanded array under the ordered selection. The indices and walks stay valid while the rings keep their order and identities. A failed expansion publishes no array. The [repeated resolution case](../../../src/internal/curve/engineCurve/planContourWalks64.test.ts) passed with a missing endpoint on both attempts and zero further identity reads on a repeated successful resolution.

Callers share the returned array and must leave it unchanged. The loft passes it to a strip that only reads it. The planner belongs to one loft, so an edited ring needs a new planner and cannot reach a kept walk.

- satisfied: true

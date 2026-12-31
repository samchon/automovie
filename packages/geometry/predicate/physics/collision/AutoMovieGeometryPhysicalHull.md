# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.prepareNearest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareNearest` takes points that span a volume and gives a reader of the signed distance of a local point, with the surface point and normal on request. It needs neither a collider record nor a pose. It is a static query of one shape and moves nothing, so it belongs to Geometry. `src/internal/convex-hull/physical-hull/prepareReadPhysicalHullFacesPoint.ts` answers for it and also for the hulls of `preparePhysicalShapeNearest`, by which Physics projects a point on a placed collider.

Any point set is admitted, and one without volume is refused. The only threshold is the weld distance of the hull, which follows from its greatest coordinate. `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts#prepareNearest reports full contact and scalar signed distances across shapes, scales and degenerate refusal` reads a box and a tetrahedron from a millimetre to a kilometre and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. With `details` false the reader makes no contact record. Both modes run the same ordered tests, so they agree on the distance.
- Shape construction: Reviewed and applied. The hull and its table of planes and edges are built once. Coplanar triangles are one face, so a box is read by 6 planes and 24 directed edges, where its 12 triangles have 36.
- Spatial queries: Reviewed and applied. A read tests all F planes. Inside, the greatest signed plane decides at once. Outside, the face farthest in front is tried first, and the edges are visited only of faces whose plane is nearer than the best edge so far. That plane distance is a lower bound for the face. The control visits every edge of every facing face.
- Coupling: Reviewed and applied. Each point is projected directly, without iteration.
- Numerical decisions: Reviewed and applied. Equal depths keep the first face in the order of the hull. Squares that overflow fall back to a scaled length. A plane sign that rounding turns moves the answer to the neighbouring face or edge, whose distance there differs by that rounding only.
- Approximation: Reviewed and applied. The faces stand off the points by no more than the weld distance, 1e-12 of the greatest coordinate, so the reading misses the hull of the points by that much and the rounding of three products.

`src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts#nearest freezes face, edge and corner distances across point edits without rereading coordinates` states the three features with their analytic distances. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds one hull, and any number of reads use its flat table. The reader keeps numbers and not the caller's points, so a later edit does not reach it and a new reader follows an edit and its undo. The buffer of plane distances belongs to the reader and is lent to one read at a time, so a point whose accessor reads again does no harm. Preparing N readers for N probes would extract the hull N times.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.createShapeFactory

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`createShapeFactory` opens a group of hull colliders that share one identity rotation. `packages/human/src/internal/model/humanSegmentGeometry.ts` builds the pieces of its segments through it. The factory in `src/internal/physical-shape/hull/createPhysicalHullShapeFactory.ts` knows only points and names, so the planks of a crate are the same kind of input as the bands of a limb.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Opening a group makes one quaternion and two functions. No hull is built.
- Shape construction: Reviewed and applied. K hulls share one rotation record, where separate records would be K.
- Spatial queries: Reviewed and inapplicable. Opening a group reads no point.
- Coupling: Reviewed and inapplicable. There are no unknowns.
- Numerical decisions: Reviewed and inapplicable. The identity is written exactly.
- Approximation: Reviewed and inapplicable. Nothing is fitted.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rotation belongs to the factory, and two factories share nothing. The definition says that all hulls of a group share the record, so an edit of it turns the whole group. Human opens one group for each figure and edits no rotation. `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts#places scaled hulls from two live origins and keeps the supplied face owner` states the sharing and has not run on these sources.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.offset

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`offset` gives the place of a hull whose points are stated about one origin and whose body has another. It is the difference of the two, in the form that `shape` takes as its position. Both origins are read through functions, so the result follows them where they stand at the call. It is one step of assembling a shape, and the arithmetic is the shared `src/internal/vectors/vector3/subtract.ts`.

Two places enter and nothing else, so no body, scale or shape can matter. `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts#places scaled hulls from two live origins and keeps the supplied face owner` places hulls of two sizes with it and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each function is called once, and three differences are formed.
- Shape construction: Reviewed and inapplicable. A displacement is no shape.
- Spatial queries: Reviewed and inapplicable. Nothing is searched.
- Coupling: Reviewed and inapplicable. The coordinates do not depend on each other.
- Numerical decisions: Reviewed and inapplicable. Nothing is compared.
- Approximation: Reviewed and inapplicable. Each coordinate is the nearest binary64 value of its difference.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both places are read at the call and none is kept, so a moved place needs only another call. Three subtractions leave nothing that a preparation could save.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHull.ts#AutoMovieGeometryPhysicalHull.IShapeFactory.shape

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`shape` makes the collider record of a hull from its name, material, place and points, and takes a hull that the caller already has. Human's `humanSegmentGeometry.ts` builds the hull of a band to judge it and hands the same hull over. Every reader of a physical shape takes the record.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a supplied hull the faces are built when `hull` is first read, and never for a record that is only stored.
- Shape construction: Reviewed and applied. A supplied hull saves the whole extraction. The caller vouches that it belongs to the points.
- Spatial queries: Reviewed and inapplicable. The record answers no query itself.
- Coupling: Reviewed and applied. The hull depends on the points alone, not on the place or the material.
- Numerical decisions: Reviewed and applied. A coordinate counts as unchanged when its bits are the same, which tells the two zeros apart. At worst that builds a hull once more.
- Approximation: Reviewed and inapplicable. The record keeps the points as they are. The tolerance of the faces belongs to `AutoMovieGeometryPhysicalHullFaces.build`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The points stay editable, so each read of `hull` compares the N points with the copy its faces were built from. That costs 3N comparisons against an extraction. An unedited record builds its hull at most once, and not at all where one was supplied. An edit builds one hull and its undo one more, because the undo changes the points again and only the last copy is kept. The copy lives in the record and dies with it, and a change of place or material compares nothing. The shape readers in Geometry read `hull` once when they are prepared. `src/physics/collision/AutoMovieGeometryPhysicalHull.test.ts#hull readers follow in-place point edits and undo without changing retained distances` states these counts and has not run on these sources.

- satisfied: true

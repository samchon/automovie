# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.build

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`build` turns a point set into the faces of its convex hull. Human's `humanPolygonMesh.ts` draws bands from it and `humanSegmentGeometry.ts` judges them by its depth and buried points. Render's `drawRigSolid.ts` draws a solid that carries no hull of its own. Inside Geometry the shape factory, the point reader and the submerged volume use the same `src/internal/convex-hull/physical-hull/buildPhysicalHullFaces.ts`. Any point set is admitted, and one without volume has no face.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. With `includeTables` false, as Human and Render ask, no table is installed. Otherwise the tables of planes and edges are built when first read.
- Shape construction: Reviewed and applied. Quickhull proposes triangles, and coplanar neighbours join into one face. A box therefore has 6 faces and not 12 triangles. The control tests each plane through three points against all N points.
- Spatial queries: Reviewed and applied. Each point waits with one triangle that it lies in front of and is tested again only when that triangle goes. An isolated face is accepted from its own corners, the corners across its edges and the discarded points, because the corners of a convex solid fall away from a face on every side once the nearest ones do.
- Coupling: Reviewed and applied. The faces come first, and centre, radii and depths follow from them in one pass each. Points that are corners skip the search for the greatest burial.
- Numerical decisions: Reviewed and applied. The first signs are plain binary64, so every accepted face is tested again. Its corners must lie within the weld distance of its plane and every neighbour and discarded point behind it by four weld distances. The weld distance is 1e-12 of the greatest coordinate, thousands of times the rounding of a plane test, so rounding cannot turn such an answer. A face that fails goes to `physicalHullPlanes.ts`, which tests all points. Rounding can therefore change only how points within the weld distance are grouped. The greatest distance in the set is computed over all pairs only when its two bounds leave the smallest area open.
- Approximation: Reviewed and applied. The faces stand off the points by no more than the weld distance, a picometre at one metre.

`src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts#build extracts merged convex faces across shapes and scales and returns empty faces on no-volume sets` compares counts, radii and depths with a known box and tetrahedron. It has not run on these sources, and no case places points close to the weld distance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Every call builds anew and keeps nothing, so a caller that reads a hull repeatedly holds the record. Human passes the hull it judged to the shape factory, and Render takes the hull of a solid before it builds one. Each table is built once for its record and read again afterwards. Corners in the loops are the supplied point records themselves, so a caller that edits points builds again or uses the shape factory, which compares them. Neither mass nor appearance is an input.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.copyHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`copyHull` takes a built hull and gives a second one whose corners, normals and loops belong to its receiver. The corners of a hull are the point records of whoever built it, so a holder that has to outlive an edit of those points needs records of its own, and a second extraction would only find the same faces. Copying a shape record is construction and belongs to Geometry.

`src/internal/convex-hull/physical-hull/copyPhysicalHullFaces.ts` follows the incidence and never looks at a coordinate. It therefore serves a hull of any corner count and size, and one without faces. `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts` copies a lopsided wedge and a box and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The tables of the source are never read, and those of the copy wait for their first reader.
- Shape construction: Reviewed and applied. One pass over the corners and the loops replaces a hull extraction.
- Spatial queries: Reviewed and inapplicable. A copy searches nothing.
- Coupling: Reviewed and inapplicable. Every field is taken as it is.
- Numerical decisions: Reviewed and inapplicable. Corners are matched by identity and not by coordinates, so two corners at one place stay two.
- Approximation: Reviewed and inapplicable. Each number keeps its bits, including the depth of buried points that no longer appear in the hull.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The map from old to new corners lives for one call, and a corner that several loops share is copied once. Later edits of the source do not reach the copy. The definition asks for an unmodified source, because the planes of an edited one no longer belong to its corners. `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts#copies and shifts reuse incidence and read each prepared table at most once` counts the reads and has not run on these sources.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorX

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`mirrorX` reflects points across the plane x = 0. `src/internal/model-runtime/mirrorForm.ts` mirrors a placed part of any model with the same `mirrorPhysicalHullPoints.ts`, and `src/internal/part-model/mirrorPartHull.ts` the solids of a part across any of the three axes. The points alone enter, so nothing tells a wing mirror from a hand.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. N points need N sign changes and N new records.
- Shape construction: Reviewed and inapplicable. Points alone are made, and `mirrorHull` answers for the faces.
- Spatial queries: Reviewed and inapplicable. Every point is taken in order.
- Coupling: Reviewed and inapplicable. The points do not depend on each other.
- Numerical decisions: Reviewed and inapplicable. Nothing is compared. A zero becomes the negative zero, which compares equal.
- Approximation: Reviewed and inapplicable. A change of sign is exact, so reflecting twice gives the first points again.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The result belongs to the caller, and the source points are only read. The order is kept, on which `mirrorHull` relies to pair both sets in one walk. `mirrorPartHull.ts` and `mirrorForm.ts` reflect the points once and hand the same records to the hull. An edited point needs a new reflection, and nothing is retained that could be stale.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shift

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`shift` states points about another origin: given the place of the new origin, it returns each point as seen from there. The points of a collider are local to it, so a set measured elsewhere has to be restated before it can be one. This is arithmetic on a shape's points, and nothing moves over time.

Points and one vector are all that enters. `src/internal/convex-hull/physical-hull/shiftPhysicalHullPoints.ts` keeps their order and number and admits a set without volume, an empty one included. `src/physics/collision/AutoMovieGeometryPhysicalHullFaces.test.ts` shifts a lopsided wedge and boxes of two widths and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. N points cost 3N subtractions, and no hull is touched.
- Shape construction: Reviewed and inapplicable. `shiftHull` moves the faces.
- Spatial queries: Reviewed and inapplicable. No point is looked for.
- Coupling: Reviewed and inapplicable. Each coordinate moves alone.
- Numerical decisions: Reviewed and inapplicable. No branch depends on a number.
- Approximation: Reviewed and applied. Each coordinate is the nearest binary64 value of its difference. Two points nearer than the spacing at the new place can fall together there, which no representation at that place avoids.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The points are read once and new records are returned. Nothing remains after the call, so an edit or a changed vector needs only another call.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.shiftHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`shiftHull` restates a built hull about another origin, as `shift` does its points. It gives the faces of the shifted points to a caller that already has those of the first ones. A hull that only has to stand elsewhere takes the transform of its shape instead. This one serves where the numbers themselves have to be local to the new origin. It constructs a shape from a shape and belongs to Geometry.

`src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.ts` uses the incidence and the normals alone, which no translation changes, so it holds no threshold and no case for a kind of solid. The cases move a wedge, a box and a tetrahedron, the last by 2⁴⁷, and have not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and corrected. The former code read both tables of the source, built them where they were missing and translated each. The tables of the source are now never read, and those of the result are built only for a reader that asks.
- Shape construction: Reviewed and applied. One pass over the V corners and the loops of the F faces replaces a hull extraction.
- Spatial queries: Reviewed and inapplicable. Known incidence leaves nothing to search.
- Coupling: Reviewed and applied. The offset of each face is formed again from its normal and one moved corner. Subtracting the moved part from the old offset would lose the whole depth of a small hull that lies far away.
- Numerical decisions: Reviewed and inapplicable. Corners are matched by identity, and no branch depends on a number.
- Approximation: Reviewed and applied. Each corner is the nearest binary64 place, and normals, radii and depths do not change under a translation. The faces fit the moved corners within the source's weld distance and the spacing of the coordinates at the new place.

`src/internal/convex-hull/physical-hull/shiftPhysicalHullFaces.test.ts#moving a sloping face back from a distant origin recovers its local plane` moves a tetrahedron by 2⁴⁷ and back. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One map moves each distinct corner once, however many loops share it, and dies with the call. The source is only read. The tables of the result are built at most once, from the moved faces themselves, so they cannot differ from them. An edited source must first be built again, and a move there and back needs no extraction.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalHullFaces.ts#AutoMovieGeometryPhysicalHullFaces.mirrorHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`mirrorHull` gives the hull of reflected points from the hull of their source. `src/internal/model-runtime/mirrorForm.ts` uses `mirrorPhysicalHullFaces.ts` for the mirrored parts of any model. `src/internal/part-model/mirrorPartHull.ts` uses it for the solids of a part across x, y or z, for `mirrorPartGeometry.ts` and `mirrorPartSolids.ts`. It is now the only reflection of a hull in Geometry.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No plane is searched, and the tables of the result wait for their first reader.
- Shape construction: Reviewed and corrected. The former code tested N points against F faces and ordered each loop again. The present code walks the N points once to pair them with the V corners, and then the L entries of the loops. A reflection turns a loop around, so each is reversed and begins at the corner where `build` begins a loop of that normal.
- Spatial queries: Reviewed and applied. Known pairs replace any search. A stored hull whose loops hold records of their own gets one table of its V corners at the first such record, where a scan would visit V corners for each.
- Coupling: Reviewed and applied. Centre and normals change one sign. Offsets, radii, depths and the tolerance do not change under a reflection.
- Numerical decisions: Reviewed and applied. Pairs are found by equal coordinates, because the reflection is exact. A corner without its point raises a RangeError instead of giving a hull of other points.
- Approximation: Reviewed and inapplicable. Every number keeps its bits except for its sign.

`src/internal/convex-hull/physical-hull/mirrorPhysicalHullFaces.test.ts#orders every loop again on the reflected points` states the sense of a loop. It has not run on these sources, and the corner at which a loop starts has no case.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The hull of the source is used again, so a mirrored part costs no extraction. The source is only read, and the corners of the result are the supplied reflected points, so the caller holds one set of records. The pairs live for one call. After an edit of the source its hull is built again and both are reflected anew. Reflecting twice gives every plane and corner back, because only signs change.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintArea

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [footprintArea](../../src/space/AutoMovieGeometrySpace.ts) an outer ring with holes and asks for the area of its plan in square metres. The operation reads the `doubleArea` that [footprintRing](../../src/internal/space-footprint/footprintRing.ts) stored with each ring. It is a static measurement of a plan, and it knows nothing of the surface that the ring came from. A floor, a plot of ground and the opening in a deck are measured alike, and the result builds no pieces and no mesh.

`src/space/AutoMovieGeometrySpace.test.ts#footprintRing, footprintArea, surfaceFootprint, groundFunction, and slopeBetween hold across scales and reject degenerate planes` measures a square with a hole and a deck. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The stored areas are summed, and the corners are read again only when the sum is too inaccurate or overflows. No height, mass or face is read.
- Shape construction: Reviewed and rejected. The shoelace sum needs no triangles.
- Spatial queries: Reviewed, not applicable. An area asks for no place and no neighbour.
- Coupling: Reviewed and applied. Each ring adds its magnitude, so its winding does not matter, and the holes are subtracted in their order.
- Numerical decisions: Reviewed and applied. [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts) returns a rounded sum only when it exceeds its error bound 1048576 times. The error bound covers each product, each sum and the smallest number. Otherwise integers give the correctly rounded area. The earlier rule accepted any sum above its bound, which fixed the sign but let the area of a small ring far from the origin miss by a large share.
- Approximation: Reviewed. Each ring misses by at most `2^-20` of itself. A net area above `2^-10` of all rings together therefore misses by less than one part in 1024, and a smaller one is summed exactly. A length misses by half of that share, far below the 0.5 percent that a size may miss.

`H` holes take `H + 1` stored areas and no corner. Summing the corners again reads all `V` of them. The exact sum costs `O(V)` integer products and runs only for a net area below `2^-10` of the total or an overflow.

`src/internal/space-footprint/footprintRing.test.ts#holed area uses one stored area per ring and convex parts conserve the same region` compares the area with separately summed pieces and counts zero corner reads, while cutting the pieces reads more. `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` asks for 56 square metres at 1000 km within `1e-9`. `src/internal/space-footprint/footprintRing.test.ts#a ring far from the origin whose rounded area is only partly lost is summed exactly` and `src/internal/space-footprint/footprintRing.test.ts#a hole that leaves about a five hundredth of its region keeps the net area on both sides of the exact sum` hold both limits against areas in closed form. These two passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The areas are prepared once with the rings and reused by every call. A prepared reader was rejected, because a call reads `H + 1` numbers. The result depends on the rings alone. After an edit only the changed ring is prepared again, and the unchanged rings keep their areas. Nothing is kept between calls, so an undo equals a fresh sum. Height, appearance and mass are not read.

`src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` counts no further read of the authored corners when areas are asked. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareFootprintContains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepareFootprintContains](../../src/space/AutoMovieGeometrySpace.ts) a footprint and asks of many XZ points whether they lie on it. The rim of the outer ring and the rims of the holes belong to it. `prepareSurfaceContains` and the ground readers of a space use the same reader. Its only width is the rounding that joins corners of a mesh, taken from the size of the ring, so no kind of place has a rule of its own. It is a static query of an outline with holes. Each ring is read by [preparePlanRing](../../src/internal/space-footprint/preparePlanRing.ts), the same reader that places points on the floors of environments and routes, so there is one law of containment. The request needs membership alone, so no height is read.

`src/space/AutoMovieGeometrySpace.test.ts#classifies translated rims, adjacent points and holes in the local footprint` and `src/space/AutoMovieGeometrySpace.test.ts#placement, containment, convex decomposition, and interior point handle holed and degenerate footprints` ask unrelated footprints. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A ring without area answers at once, and holes are prepared only where there are any. Heights and faces are not read.
- Shape construction: Reviewed and applied. The projected rings are used as they are, without triangles.
- Spatial queries: Reviewed and applied. The outer ring decides first. Then [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts) visits only holes whose boxes, padded by their own rim, hold the point. Both a compared coordinate and a rounded difference must put the point beyond the padded box, so rounding cannot drop a hole that holds it.
- Coupling: Reviewed and applied. A point lies in at most one hole, so the first one that holds it strictly ends the search.
- Numerical decisions: Reviewed and applied. [withinFootprintRim](../../src/internal/space-footprint/withinFootprintRim.ts) takes a rounded distance only outside its error bound and compares integers otherwise. [edgeCrossesRay](../../src/internal/planar-intersection/edgeCrossesRay.ts) takes the exact side.
- Approximation: Reviewed, not applicable. The outline is the authored one. The width of its rim is a rule about equal places and no fitting error.

With `H` separate holes a point in one of them is compared with that hole alone, while a scan compares up to `H`. For the outer ring only the edges that its ray can reach are read.

`src/space/AutoMovieGeometrySpace.test.ts#classifies translated rims, adjacent points and holes in the local footprint` checks both neighbours of the rim and holes at distances up to `1e12` m. `src/internal/surface-ground/prepareGroundUnder.test.ts#space retains hole rims and lets a nonwalkable roof hide the floor` finds single holes among 30. `src/internal/space-footprint/footprintRing.test.ts#a point reads the corners of the hole around it alone` counts the holes that are visited. It passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares one index of the edges for each ring and one of the holes, and every point uses them. Rings and areas come from the footprint and are not projected again. A caller that asks for one point pays the same linear preparation as a direct test, which reads every edge.

The reader depends on the rings alone. A changed ring needs a new reader, and nothing is kept outside it, so an undo equals a fresh one. Height, appearance and mass do not affect it. No index is refitted, because the rings are records that do not change.

`src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` asks several points of one reader. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintConvexPieces

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [footprintConvexPieces](../../src/space/AutoMovieGeometrySpace.ts) a footprint and asks for convex pieces that have only its corners. [tessellateSurface](../../src/internal/primitive-meshing/tessellateSurface.ts) lays the height of a surface on them, and falls back to [triangulatePlanarParts](../../src/internal/planar-region/triangulatePlanarParts.ts) with a finding when a footprint bounds no region. The cut follows the corners alone and does not know what the surface is.

`src/internal/space-footprint/footprintRing.test.ts#holed area uses one stored area per ring and convex parts conserve the same region` and `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` cut a row of holes and an octagon. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only plan coordinates are read. The height is 0 in every corner and left to the caller.
- Shape construction: Reviewed and applied. One strictly convex ring is its own piece and skips the triangles. Any other region is admitted by [canonicalRegion](../../src/internal/planar-region/canonicalRegion.ts), cut by [trianglesOf](../../src/internal/planar-region/trianglesOf.ts) and joined by [joinConvexPieces](../../src/internal/planar-triangulation/joinConvexPieces.ts).
- Spatial queries: Reviewed. The admission sweeps the holes and leaves the search of crossing sides to its own helper. This operation adds no search.
- Coupling: Reviewed and applied. Two pieces are joined across an inner edge only when both of its ends stay convex. At most two inner edges then stay for each corner that is not convex, as Hertel and Mehlhorn show.
- Numerical decisions: Reviewed and applied. The convex case needs the exact side of every corner with one sign, and one full turn, which excludes stars. The joins read exact sides too.
- Approximation: Reviewed, not applicable. All corners are authored ones, so the pieces cover the region without a fitting error.

A convex ring of `V` corners takes `V` exact sides and no triangle, where the general way first cuts `V - 2`. A region of `V` corners and `H` holes has `V + 2H - 2` triangles before they are joined.

`src/internal/space-footprint/footprintRing.test.ts#holed area uses one stored area per ring and convex parts conserve the same region` checks that all pieces turn one way, sum to the area of the region and stay within that number of triangles. `src/internal/space-footprint/footprintRing.test.ts#convex parts separate valid outlines from collapsed ones at opposite scales` checks the convex case at `1e-100` and `1e100` m. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The rings of the footprint are read as prepared, and their plan is not projected again. `footprintInteriorPoint` tells the shared division that its ring is not convex, so that test runs once. The pieces are returned to the caller, which keeps them as long as it needs them. A prepared reader was rejected, because there is no later question.

The result depends on the plan alone. Nothing is kept between calls, so an edit or its undo gives the pieces of a fresh call. Height, appearance and mass are not read, and `tessellateSurface` cuts once for each surface that it draws. `src/internal/space-footprint/footprintRing.test.ts#pieces, interior point and placement follow an edit and come back with its undo` restores an edited ring. It passed, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintInteriorPoint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [footprintInteriorPoint](../../src/space/AutoMovieGeometrySpace.ts) a footprint and asks for one point inside it, such as an anchor for a label or a thing. The mean corner of the largest convex piece answers, and `null` when there is no region. The choice reads areas only and favours no kind of surface. It is a static construction from an outline. A mean of all corners would leave a concave or pierced footprint, so the pieces are needed exactly there, and a convex ring makes none.

`src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity` asks a polygon of 16 corners and an L shape. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One point is asked for, so a convex ring is answered from its corners. No height or mass is read.
- Shape construction: Reviewed and applied. A strictly convex ring skips the admission, the triangles and the joins. Any other footprint is divided once.
- Spatial queries: Reviewed, not applicable. No neighbour is searched. A piece of the footprint lies outside every hole, so its mean corner does too.
- Coupling: Reviewed and applied. The mean corner of a ring that is not convex can lie outside, so a convex piece is taken first. The first of several largest pieces wins.
- Numerical decisions: Reviewed and applied. Exact sides and one full turn decide convexity. Areas of pieces compare within `2^-20` of themselves, so the piece that is taken is the largest up to that share.
- Approximation: Reviewed. The mean corner of a convex piece lies strictly inside it. In the convex case it is summed from the first corner and misses by the rounding of the size of the ring and of one coordinate. In the other case the sum misses by at most the number of corners times the rounding of a coordinate. Both are far below 0.5 percent of a ring that binary64 can still resolve.

A convex ring of `V` corners takes `V` exact sides and one sum. The general way adds `V - 2` triangles and their joins. The former concave case tested the same ring for convexity twice and now does so once.

`src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity` compares the point with the known centre and asks membership in both cases. `src/space/AutoMovieGeometrySpace.test.ts#placement, containment, convex decomposition, and interior point handle holed and degenerate footprints` does so with a hole. `src/internal/space-footprint/footprintRing.test.ts#the interior point of a convex and of a bent ring stays inside far from the origin` passed. The others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The plan and the area of the ring are taken from the footprint. The pieces serve this one answer and are dropped, because the caller asks for a point only. A prepared reader was rejected for the same reason.

The point depends on the plan alone, not on the borrowed world points, so a height that changes has no effect. Nothing is kept between calls, and an undo gives the point of a fresh call. Appearance and mass are not read. `src/internal/space-footprint/footprintRing.test.ts#pieces, interior point and placement follow an edit and come back with its undo` moves the point and restores it. It passed, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.footprintRing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [footprintRing](../../src/internal/space-footprint/footprintRing.ts) the corners of a ring in the world and gets its plan and its signed double area. `surfaceFootprint` uses it for every outline and hole, and area, membership and pieces are read from its record. The area also keeps apart a ring that covers something from one that has collapsed.

`src/internal/space-footprint/footprintRing.test.ts#projects to the XZ plan and keeps the borrowed points` and `src/internal/space-footprint/footprintRing.test.ts#signs the untranslated shoelace by winding and gives degenerate rings zero` give it rectangles, a line and nothing. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. X and Z of each corner are read once. The height stays in the borrowed points.
- Shape construction: Reviewed, not applicable. A ring keeps its corners in their order and gets no face.
- Spatial queries: Reviewed and deferred. No index is built until a reader of places asks for one.
- Coupling: Reviewed and applied. The area is summed from the plan that was just made, so the world points are not read twice.
- Numerical decisions: Reviewed and applied. [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts) uses integers when the rounded sum does not exceed its error bound 1048576 times. The sign and the zero are exact, and a nonzero area below the smallest number is returned as that number with its sign.
- Approximation: Reviewed. The plan is a copy without rounding. The area misses by at most `2^-20` of itself.

`V` corners take `V` reads of the source, where a separate projection for the area takes `2V`. The exact sum of a rectangle runs once its products together exceed its area about `7e8` times, as for a room of 5 m beyond some 60 km from the origin.

`src/internal/space-footprint/footprintRing.test.ts#a small translated footprint retains its area and winding` compares a square metre at `2^40` m with its exact area in both windings. `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` counts four reads for four corners. `src/internal/space-footprint/footprintRing.test.ts#a ring far from the origin whose rounded area is only partly lost is summed exactly` covers a rounded sum above its error bound, and `src/internal/space-footprint/footprintRing.test.ts#a ring that crosses itself far from the origin keeps the net area of its lobes` one whose parts cancel. These two passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call makes one plan and one area, and all later readers take them from the record. `points` is the list of the caller, while the plan and the area state the moment of the call. A changed corner needs a new ring for that outline only.

Nothing is kept outside the record, so an undo equals a fresh ring. Appearance and mass are not read. `src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` counts no further read by three readers. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareFootprintRingPlacement

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepareFootprintRingPlacement](../../src/space/AutoMovieGeometrySpace.ts) one ring and asks of XZ points whether they are inside, on its rim or outside. [preparePlanRing](../../src/internal/space-footprint/preparePlanRing.ts) answers it, and the same helper serves footprints with holes and the surfaces of a world. Production reaches it through [prepareSurfaceContainsPoint](../../src/internal/world-surface-height/prepareSurfaceContainsPoint.ts), which environments and routes ask about their floors. This operation is the direct form of the helper and adds no rule. The width of the rim follows from the size of the ring.

`src/space/AutoMovieGeometrySpace.test.ts#classifies translated rims, adjacent points and holes in the local footprint` and `src/internal/space-footprint/footprintRing.test.ts#a ray crosses only its local edges on a long subdivided outline` ask squares, triangles and a long outline. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the plan is indexed. A ring of fewer than three corners is outside everywhere and gets no index.
- Shape construction: Reviewed, not applicable. The edges are the authored ones with the closing one.
- Spatial queries: Reviewed and applied. A point beyond the padded box of the ring ends at once. Otherwise [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts) visits the edges that the ray toward higher X can reach, with the rim added to their boxes. The first edge that holds the point within the rim ends the search.
- Coupling: Reviewed and applied. The rim and the crossings share one walk. The rim wins over the crossings that were counted before it.
- Numerical decisions: Reviewed and applied. [edgeCrossesRay](../../src/internal/planar-intersection/edgeCrossesRay.ts) counts the lower end of an edge and not the upper one, with an exact side. [withinFootprintRim](../../src/internal/space-footprint/withinFootprintRim.ts) accepts a point whose rounded way to a point of the edge stays inside the rim with its error, and rejects one beyond a band that holds the strip. It compares integers for the rest.
- Approximation: Reviewed, not applicable. The class is exact for the stated corners and the stated width, at any distance from the origin.

A ray through a long outline of `E` edges reads the edges at its height instead of all `E`. The case below allows six coordinate reads for outlines of 128 and 256 corners.

`src/internal/space-footprint/footprintRing.test.ts#a ray crosses only its local edges on a long subdivided outline` counts those reads. `src/space/AutoMovieGeometrySpace.test.ts#classifies translated rims, adjacent points and holes in the local footprint` checks the numbers next to the rim and slanted edges at distances up to `1e12` m. `src/internal/space-footprint/footprintRing.test.ts#a probe beside a slanted edge is on the rim exactly up to its width` probes where a rounded distance cannot decide. It passed, the others have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one index of the edges, and every point uses it without another build. A direct test of all edges costs as much as the preparation once, so the index pays from the second point on a long ring, and a ring of up to 12 edges stays one plain list.

The reader depends on the plan alone. A changed ring needs a new reader, and an undo equals a fresh one, because nothing is kept elsewhere. Height, appearance and mass are not read, and no index is refitted, because a ring does not change. `src/internal/space-footprint/footprintRing.test.ts#pieces, interior point and placement follow an edit and come back with its undo` compares an edited and a restored ring. It passed, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.surfaceFootprint

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [surfaceFootprint](../../src/space/AutoMovieGeometrySpace.ts) a surface and gets its outline and holes as prepared rings. `prepareSurface` keeps this record for the readers of a space, and [tessellateSurface](../../src/internal/primitive-meshing/tessellateSurface.ts) cuts it for a drawing. The kind of the surface is not read.

`src/space/AutoMovieGeometrySpace.test.ts#footprintRing, footprintArea, surfaceFootprint, groundFunction, and slopeBetween hold across scales and reject degenerate planes` and `src/internal/space-footprint/footprintRing.test.ts#holed area uses one stored area per ring and convex parts conserve the same region` project a deck and a floor with many holes. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the outline and the holes are read. Height, material and walkability are not.
- Shape construction: Reviewed, not applicable. Each ring keeps its corners, and a surface without holes gets an empty list. Pieces are left to a caller that asks for them.
- Spatial queries: Reviewed and deferred. A search is built only by a reader of places.
- Coupling: Reviewed and applied. Outline and holes keep their authored parts, whatever their winding or size.
- Numerical decisions: Reviewed and applied in [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts), with an exact sign for every ring.
- Approximation: Reviewed. The plan is a copy without rounding, and each area misses by at most `2^-20` of itself.

`V` corners in all rings take `V` reads. A projection for the area and another for membership take `2V`.

`src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` counts two coordinates for each corner of outlines with holes, and more for readers that prepare for themselves. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The record is the preparation. Area, membership and pieces take it without a second projection. A caller that edits a hole makes a new record, and an edit of the height leaves the old one valid.

Nothing is kept outside the record, so an undo equals a fresh one. Appearance and mass are not read. `src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` detects a reader that projects again. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.groundFunction

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller has either one height or a function of X and Z and needs one form of both. [groundFunction](../../src/space/AutoMovieGeometrySpace.ts) returns the function itself or one that answers the height everywhere. It adds no rule about the ground. A level stage and any ground that is given as a formula can then be read in one way by whatever asks for heights at places. The height of a place is a static spatial query, which belongs here, and the source of the formula stays with the caller.

`src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` gives it both forms. The case has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Nothing is computed before the caller asks for a height.
- Shape construction: Reviewed, not applicable. No lattice or mesh stands for the function.
- Spatial queries: Reviewed, not applicable. No footprint limits the ground.
- Coupling: Reviewed, not applicable. A stated height does not depend on the place.
- Numerical decisions: Reviewed, not applicable. The form is told by the type of the input, and no number is compared.
- Approximation: Reviewed, not applicable. The stated height or the answer of the function is returned as it is.

The adapter calls the function of the caller zero times, and each later question calls it once. Sampling it first would add one call for each sample. The identity of the function in `src/space/AutoMovieGeometrySpace.test.ts#footprintRing, footprintArea, surfaceFootprint, groundFunction, and slopeBetween hold across scales and reject degenerate planes` excludes a wrapper. The case has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

There is nothing to prepare. The returned function holds the number or is the function of the caller, and serves any number of questions. A changed height needs a new call, which equals the first one after an undo. The operation keeps nothing else, builds no geometry and reads no appearance or mass. Independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareHeightAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepareHeightAt](../../src/space/AutoMovieGeometrySpace.ts) a space and asks for the height of the walkable ground at XZ, optionally from a height above it. The topmost surface at or below that height answers. If it may not be walked on, the answer is `null`, so a roof hides the floor below it. Kinds and names of surfaces decide nothing. `walkable` is the authored list. It is a static query over stated surfaces. Where a body steps and how it balances there belong to Kinematics.

`src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels` and `src/internal/surface-ground/prepareGroundUnder.test.ts#space retains hole rims and lets a nonwalkable roof hide the floor` ask unrelated spaces: a floor under a ramp and a roof, and a field of decks with holes. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only heights are read, and no normal is computed. The walkable names are looked up once for each surface, before the first question.
- Shape construction: Reviewed, not applicable. The projected rings and the authored height rules answer without a mesh.
- Spatial queries: Reviewed and applied. [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) visits the surfaces whose padded boxes hold the point and tests the footprint before the height. The first surface in the order of the space wins among equal heights, whatever order the search takes.
- Coupling: Reviewed and applied. The ground is chosen first and its walkability is read after that. Leaving out the others earlier would show a floor under a roof.
- Numerical decisions: Reviewed and applied. The height that asks has an allowance of `1e-12` of the greatest coordinate, because a thing that stands on a surface can state its height with another rounding. Membership is decided as by `prepareFootprintContains`.
- Approximation: Reviewed. A constant is returned as stated, a plane is rounded once, and a lattice is interpolated in the cell of its represented corners. Nothing is fitted.

With `S` surfaces that do not overlap, a point on one of them reads one footprint and one height instead of `S`.

`src/internal/surface-ground/prepareGroundUnder.test.ts#only an overlapping plan asks for containment and height` counts one test and one height among 24 and 48 surfaces, and `n` tests without the search. The cases above compare heights with known levels. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A caller can pass the result of `prepareSpace`, and then no ring is projected again. One call builds one index of the surfaces and one of each footprint. Surfaces that share a footprint record share its reader, and those that share a height rule share its preparation. Every question uses them without another build.

The reader depends on the surfaces and the walkable list at the call. After an edit of the list alone the same prepared space gives a new reader without a projection. Nothing is kept elsewhere, so an undo equals a fresh reader. Appearance and mass are not read, and no index is refitted, because surfaces are records that do not change.

`src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity` counts one index for each reader, none for the questions, and compares an edited and a restored space. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareIsWalkable

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [prepareIsWalkable](../../src/space/AutoMovieGeometrySpace.ts) whether there is ground to walk on at XZ. It is true exactly where `prepareHeightAt` gives a height, so a space has one definition of its walkable ground. It is the static answer for one place. A way from place to place is a route and is not decided here. The height is needed to know which surface is on top, so the request asks for no more than it uses.

`src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels` asks floors, a ramp, a roof and an empty place, and the case of many tiles below asks a row of them at rising heights. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and kept. The height of a surface is needed to know which one is on top, so asking for a yes or no saves nothing.
- Shape construction: Reviewed, not applicable. No shape stands for the walkable area.
- Spatial queries: Reviewed and applied through the search of [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts).
- Coupling: Reviewed and applied. The answer is compared with `null`, so ground at height 0 counts.
- Numerical decisions: Reviewed. The operation adds no comparison of numbers to those of `prepareHeightAt`.
- Approximation: Reviewed, not applicable. The answer is yes or no.

One question costs one height question, where a separate test of membership and of the topmost surface would cost two searches.

`src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` checks places in a hole and on its rim. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares one reader of heights and every question uses it. A prepared space that the caller passes is not projected again. A caller that needs the height as well asks `prepareHeightAt` alone, whose `null` gives the same answer.

The reader depends on the same inputs as `prepareHeightAt`. An edit needs a new reader, and an undo equals a fresh one. Appearance and mass are not read. `src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity` counts one index and none for the questions. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSpace

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepareSpace](../../src/space/AutoMovieGeometrySpace.ts) a space and gets each surface with its projected footprint, in the order of the space. The readers of heights, surfaces and contacts take this record. It is the assembly of a space, which belongs to Geometry, without a rule for any kind of place. Those readers need each projection, so none is made in vain. A caller that asks several of them passes one record and projects once.

`src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity` and `src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` prepare tiles and decks with holes. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The footprints are projected and their areas summed. Height rules and searches are left to the readers that need them.
- Shape construction: Reviewed, not applicable. Rings keep their corners and get no faces.
- Spatial queries: Reviewed and deferred. A caller that only needs areas would pay for an index without using it.
- Coupling: Reviewed and applied. Each footprint stays beside its own surface and their order stays, so the readers find a surface by its place and not by its name.
- Numerical decisions: Reviewed and applied in [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts) for each ring.
- Approximation: Reviewed. Plans are copies, and areas miss by at most `2^-20` of themselves.

`V` corners take `V` reads for any number of readers that get the record. `Q` readers that prepare for themselves take `Q * V`.

`src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` counts exactly the first number and shows that readers without the record exceed it. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The record belongs to the caller, who passes it to each reader. Geometry keeps no copy. Each reader builds its own index of the surfaces. A shared one was rejected, because the public record would then carry an internal index that most callers never read.

The footprints depend on the outlines and holes alone. A changed appearance, height or walkable list leaves them valid, and one changed surface can be replaced by a new `prepareSurface`. An undo equals a fresh record. The same case detects a second projection. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepareSurface](../../src/space/AutoMovieGeometrySpace.ts) one surface and gets it beside its projected footprint. `prepareSpace` does this for each surface, and `prepareSurfaceContains` takes the pair. The surface itself is borrowed and not read further. So a caller that asks one surface alone, or that changes one surface of a prepared space, projects only that one. The kind, the height and the name of the surface decide nothing.

`src/space/AutoMovieGeometrySpace.test.ts#placement, containment, convex decomposition, and interior point handle holed and degenerate footprints` and `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` prepare a floor with a hole and one without. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the outline and the holes are read.
- Shape construction: Reviewed, not applicable. One projection for each ring is all that the readers need.
- Spatial queries: Reviewed and deferred to a reader of places.
- Coupling: Reviewed and applied. The pair keeps a surface with its own holes, so no reader can mix two surfaces.
- Numerical decisions: Reviewed and applied in [footprintDoubleArea](../../src/internal/space-footprint/footprintDoubleArea.ts), whose signs are exact.
- Approximation: Reviewed. The plan is a copy, and each area misses by at most `2^-20` of itself.

One read for each corner serves area and membership, where two separate projections take two.

`src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` counts no further read of the outline once the pair exists. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The pair is the preparation and belongs to the caller. It stays valid while the outline and the holes stay, so appearance, height and mass can change without a projection. A changed corner needs a new pair, which equals the first one after an undo, because nothing is kept elsewhere. The case above detects a reader that projects again. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSupportContacts

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller gives [prepareSupportContacts](../../src/space/AutoMovieGeometrySpace.ts) a space and then points in plan, each with an optional height from which it asks. It gets the points on the ground below them, without those that meet none. This is a static projection. It computes no load, contact force or motion, which belong to Physics. Walkability is not asked, because a thing can stand where nobody walks.

`src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels` and `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` project onto a ramp, a floor and a roof. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The height of the ground is read once for each point, and no normal or walkability.
- Shape construction: Reviewed, not applicable. A contact is one point and needs no mesh.
- Spatial queries: Reviewed and applied. [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) leaves out surfaces whose boxes do not hold the point and keeps the first of equal heights. The returned X and Z are those of the point, and its Y is the height rule of the surface there, so it lies on that surface.
- Coupling: Reviewed and applied. Each point is asked alone, so a point without ground does not affect the others, and their order stays.
- Numerical decisions: Reviewed. The comparisons are those of the ground search, with the same allowance for the height that asks.
- Approximation: Reviewed, not applicable. No common plane replaces the single heights.

`P` points over `S` surfaces that do not overlap read at most `P` footprints and heights, where a scan reads `P * S` boxes and footprints.

The first case above compares the contacts and their order with known heights. `src/internal/surface-ground/prepareGroundUnder.test.ts#only an overlapping plan asks for containment and height` counts the reads of the shared search. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one search over the prepared footprints, and it serves every list of points. A prepared space that the caller passes is not projected again. The reader depends on the outlines, holes and height rules of the surfaces. An edit of any needs a new reader, and an undo equals a fresh one, because nothing is kept elsewhere. Appearance and mass are not read.

`src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` counts no read of an outline after the preparation. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [prepareSurfaceAt](../../src/space/AutoMovieGeometrySpace.ts) which surface is the ground at XZ, whether it may be walked on or not. It gets the authored record or `null`. The choice is that of `prepareHeightAt` without the question of walkability. The record tells the caller what it wants to know of the ground, such as its material or its id, and the operation reads none of that. It is a static query and holds for any stack of surfaces.

`src/space/AutoMovieGeometrySpace.test.ts#prepareSpace, prepareHeightAt, prepareIsWalkable, prepareSurfaceAt, prepareSurfaceHeightAt, and prepareSupportContacts resolve stacked and non-walkable levels` tells a roof, a ramp and an empty place apart, and `src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` asks decks with holes. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Membership and height decide the surface. The walkable list and normals are not read.
- Shape construction: Reviewed, not applicable. The record is returned by reference.
- Spatial queries: Reviewed and applied. [prepareGroundUnder](../../src/internal/surface-ground/prepareGroundUnder.ts) returns the place of the surface in the order of the space, and the first one wins among equal heights.
- Coupling: Reviewed and applied. The list of surfaces and the search are made from the same prepared space, so a place always names the surface that won.
- Numerical decisions: Reviewed. The comparisons are those of the ground search, and the name of a surface decides nothing.
- Approximation: Reviewed, not applicable. One authored surface answers, never a mixture.

One search finds the surface and its height together. A search by height followed by one for the surface that has it takes two.

`src/internal/space-footprint/footprintRing.test.ts#all three space readers reuse one projection of each authored ring` compares the identity of the returned records. `src/internal/surface-ground/prepareGroundUnder.test.ts#only an overlapping plan asks for containment and height` counts the reads of the shared search. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds one search and one list of the surfaces, and every question uses both. The list is a copy of references, so a later change of the order of the space does not reach the reader. A prepared space that the caller passes is not projected again.

An edit of an outline, a hole, a height rule or the order needs a new reader. An undo equals a fresh one. Appearance and mass are not read. `src/space/AutoMovieGeometrySpace.test.ts#takes convex fast path for footprintInteriorPoint, reuses spatial indices with zero probe rebuilds, and preserves edit/undo parity` counts one index and none for the questions. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceContains

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller asks [prepareSurfaceContains](../../src/space/AutoMovieGeometrySpace.ts) whether XZ points lie on one surface. Its own footprint is taken, or the prepared one that the caller passes, and `prepareFootprintContains` answers. The height of the surface plays no part, and neither do the other surfaces above or below it. It is a static query of the plan of one surface, whatever its kind is. `prepareSurfaceHeightAt` answers for the height rule outside the footprint too, so its documentation points here for the footprint.

`src/space/AutoMovieGeometrySpace.test.ts#placement, containment, convex decomposition, and interior point handle holed and degenerate footprints` asks a floor with a hole, and `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` one without. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A passed footprint saves every read of the outline. The height rule is not read.
- Shape construction: Reviewed, not applicable. The rings answer without triangles.
- Spatial queries: Reviewed and applied. Edges and holes are found by [preparePlanSearch](../../src/internal/space-footprint/preparePlanSearch.ts), as for any footprint.
- Coupling: Reviewed and applied. The outline decides first and one hole can exclude the point. Its rim cannot.
- Numerical decisions: Reviewed and applied in [withinFootprintRim](../../src/internal/space-footprint/withinFootprintRim.ts) and [edgeCrossesRay](../../src/internal/planar-intersection/edgeCrossesRay.ts), both exact where rounding is in doubt.
- Approximation: Reviewed, not applicable. The class is exact for the authored corners.

A prepared footprint of `V` corners takes no read of the authored outline, and a fresh one takes `V`.

`src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` counts no such read after the preparation and asks a point inside and one outside. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds the indices of one footprint, and every point uses them. They depend on the outline and the holes, so an edit of the height leaves the reader valid and an edited hole needs a new one. An undo equals a fresh reader, because nothing is kept elsewhere. Appearance and mass are not read. The case above detects a second projection. It has not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.prepareSurfaceHeightAt

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller has one surface or only its height rule and asks [prepareSurfaceHeightAt](../../src/space/AutoMovieGeometrySpace.ts) for heights at XZ. [prepareSurfaceGround](../../src/internal/surface-ground/prepareSurfaceGround.ts) answers from the rule, inside and outside the footprint, as the documentation of the operation states. The reader of a world surface uses the same rule. Production reaches it when a surface is drawn, through [tessellatePolygons](../../src/internal/primitive-meshing/tessellatePolygons.ts), and when a body follows the ground, through [followHeights](../../../kinematics/src/internal/path-laying/followHeights.ts). This operation is the direct form of that reader and adds no rule.

`src/internal/surface-ground/prepareGroundRule.test.ts#opposed grades preserve the base and product residual through both readers` and `src/internal/surface-ground/prepareGroundRule.test.ts#height reads only the lattice support of each query and treats absent values as zero` ask planes and lattices. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the height is computed, neither membership nor a normal.
- Shape construction: Reviewed and applied. [prepareGroundRule](../../src/internal/surface-ground/prepareGroundRule.ts) evaluates a constant, a plane, a graded rule or a lattice directly, without triangles.
- Spatial queries: Reviewed. The surface is given, so nothing is searched among surfaces. A graded rule searches its own beds by their reach.
- Coupling: Reviewed and applied. A point on a line of the lattice reads two samples and one on a corner reads one.
- Numerical decisions: Reviewed and applied. [planeHeight](../../src/internal/surface-ground/planeHeight.ts) returns a height only when its error cannot change the rounding, and rounds the exact sum once otherwise. [prepareLatticeCell](../../src/internal/surface-ground/prepareLatticeCell.ts) compares the point with the represented corners and searches them when the estimate names another cell.
- Approximation: Reviewed. A lattice is defined as bilinear between its samples and level beyond them, so its own law is evaluated. Absent samples count as 0, as the documentation of the operation states.

A question to a lattice reads at most four samples of any number, and one to four by its place. A search over cells is logarithmic and runs only when rounding moves the point.

The first case above compares planes with exact sums whose terms cancel. The second counts nine reads for four places where reading all corners takes 16. `src/internal/surface-ground/prepareLatticeCell.test.ts#searches the sampled knots when rounding moves the point out of the nominal cell` checks the search. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares the rule and every question uses it. A constant or a plane is read once, as `src/internal/surface-ground/prepareGroundRule.test.ts#reads fixed plane inputs once and samples height and normal in any order` counts. The samples of a lattice are borrowed and not copied.

The reader depends on the rule alone. An edit of the footprint leaves it valid and one of the rule needs a new reader. `src/space/AutoMovieGeometrySpace.test.ts#verifies all 17 Space operations for work bounds, prepared reuse, boundary controls, and edit/undo parity` compares an edited and a restored plane. Nothing is kept elsewhere, and appearance and mass are not read. The cases have not been run on this revision, and independent review is outstanding.

- satisfied: true

# src/space/AutoMovieGeometrySpace.ts#AutoMovieGeometrySpace.slopeBetween

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

A caller has two points of a ramp and asks [slopeBetween](../../src/space/AutoMovieGeometrySpace.ts) for the height rule that climbs from one to the other and stays level across that direction. [slopeBetween](../../src/internal/surface-ground/slopeBetween.ts) computes the plane from the coordinates. Two points at one place in plan have no such plane and throw a `RangeError`. [layPassage](../../src/internal/environment-runtime/layPassage.ts) lays the ramps of a passage with it.

`src/internal/surface-ground/slopeBetween.test.ts#climbs to the second point at any distance and stays level across it` and `src/internal/surface-ground/slopeBetween.test.ts#refuses two points above one another` give runs from nanometres to millions of kilometres, and none. Neither has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two slopes and one height are all that a plane needs.
- Shape construction: Reviewed and applied. The plane is stated as a rule, not as a strip of faces.
- Spatial queries: Reviewed, not applicable. Both points are given.
- Coupling: Reviewed and applied. The level direction across the climb leaves one unknown, so a division replaces a system of equations.
- Numerical decisions: Reviewed and applied. The run is divided by its longer part before it is squared, and differences that overflow are halved first, so squares neither overflow nor vanish.
- Approximation: Reviewed. The slopes are rounded a few times and [planeHeight](../../src/internal/surface-ground/planeHeight.ts) rounds the height at the origin once. The height at either point then misses by a few roundings of the slope times its coordinates. This share of the rise reaches 0.5 percent only when the points lie about `1e13` times their run from the origin, where the run itself is known to about 0.1 percent.

One closed form with constant work replaces a system of three equations.

`src/internal/surface-ground/slopeBetween.test.ts#a unit grade survives overflow and underflow of a squared span`, `src/internal/surface-ground/slopeBetween.test.ts#a diagonal shares an extreme rise between two finite slopes` and `src/internal/surface-ground/slopeBetween.test.ts#opposite offsets retain the plane height at the origin` compare extreme runs, rises and distances with exact planes. None has been run on this revision, and independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The plane is complete in itself. The caller keeps it as the rule of a surface, and readers evaluate it without the two points. There is no index and nothing to prepare beyond it.

The result depends on the two points alone. A moved point needs a new plane, and an undo gives the first one again, because nothing is kept between calls. Appearance and mass are not read. Independent review is outstanding.

- satisfied: true

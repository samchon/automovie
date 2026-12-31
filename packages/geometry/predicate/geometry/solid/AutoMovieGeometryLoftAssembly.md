# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.carry

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.carry](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) takes a saved net, the same tree with other sizes or places, and an optional mirror. It returns moved vertices with their normals and charts. The triangles stay those of the net. It also names faces that stay pressed, parts whose skins meet no more and pairs that may newly meet.

The inputs are sketches, frames, radii and a net, without any body or caller. The same call carries a resized ball and a joined tube. Its thresholds follow the detail of the parts and the widths of their joins. Moving a net is static shape work, so it stays in Geometry.

No production package calls `carry`. Its callers are the cases in `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a net is carried to parts of another size with another number of sketches, across a plane anywhere` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a resized ball keeps outward faces and publishes the landed chart`. They have not run on this source. An independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A changed plane, layout or winding and a trace of the wrong length are refused before any skin is shared. The first two and the trace are refused before anything is lofted. A lone part is lofted without a distance hierarchy, because its vertices walk from their saved places. The hierarchy is built and the faces are read only when the caller states a tolerance for them. No mass is computed. `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a part that joins nothing lands in the same places whether or not its faces are indexed` compares both ways. No case counts these builds.
- Shape construction: Reviewed and applied. Vertices move and no face is contoured. The result names turned faces, pressed faces, the largest residual and lost crossings.
- Spatial queries: Reviewed and applied. [findAddedLoftJoins](../../../src/internal/loft-net/findAddedLoftJoins.ts) groups vertices by owner. Above one leaf it indexes the nonempty groups. The longest incident edge, largest join radius, larger detail and target rise bound each pair's reach with the same addition order. A disjoint root eliminates all owner pairs for that target. Surviving owners return to declaration order for their individual bounds and face queries. Overlapping boxes can still admit every pair. No comparison of the new witnesses with a full search has run.
- Coupling: Reviewed and applied. The slide of the vertices is one sparse coupled solve. The transport and the search for new joins read the same shared skin.
- Numerical decisions: Reviewed. The refusals keep the order plane, node count, first changed node and winding. No independent exact control covers the signs in the search for new joins.
- Approximation: Reviewed and applied. The caller states how far a face may lie from the joined surface. `faces` then names every face for which this is not proved, and the caller contours the tree again for them. Without a tolerance the result makes no claim about faces, and `residual` speaks of vertices alone.

The triangles are those of the net, and another size can bend the skin by any amount inside them. [boundLoftFaces](../../../src/internal/loft-solid/boundLoftFaces.ts) therefore asks the surface itself. A line from a place inside the material to one outside passes the surface, even where the reading of a join jumps. Two readings of opposite sign so prove how near the surface is to one place, and every other place of the face is farther by no more than its way to the first. A face is divided until this sum keeps the tolerance. A face that fails stays open, so a missing proof never counts as one. `farthest` is the largest distance read at single places and is marked as a measured sample.

The joined surface is the one that the readings define. Each part in it lies within one detail of its cubic loft. The proof runs from the faces to the surface. The other way `missed` counts places on the parts where the surface is proved to pass and no face is near, as where parts that were joined come apart. These are single places, so a count of zero does not prove that every piece of the surface has a face.

The source settles this clause. `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#two joined balls that are carried apart miss the caps that faced each other` checks the missed places across a plane. `src/internal/loft-solid/boundLoftFaces.test.ts#a face whose corners lie on the surface stays open while its middle is farther off than the tolerance` compares the proof with a ball. `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a carried net tells faces that cut across a bend although all of its vertices lie on the tube` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#the faces of a straight tube stay within one detail of the tube when it is carried to a bent one` carry tubes. None of them has run, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call lofts each distinct sketch once, shares the skin once and indexes the tree once. The transport and the search for new joins use the same body and index. The net itself holds the graph, walks and crossings that do not depend on sizes, so a carry does not prepare them again.

The net is a value of the caller and is never written. A changed layout, plane or winding refuses it, and changed sizes, places or radii are read afresh from the tree. So an undo gives the first result again. No cache outlives the call.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a changed tree, frame or winding is refused before reading saved vertices` covers the refusals. It has not run on this source, and no case counts the shared index. An independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.mesh

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.mesh](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) takes a tree of sketched parts, unions and differences and returns one closed mesh with the part and chart of every vertex. A mirror plane states that the tree is its own reflection.

Human skin is the production caller, in [meshHumanSurface](../../../../human/src/internal/profile-loft/meshHumanSurface.ts). It reads positions, normals, faces, owners and charts, and reports the turned faces, the loose pieces and the faces without a proved distance. The cases mesh cylinders, cones, rings, stars and cut boxes through the same path. No rule names a part or a body. The thresholds are shares of the detail that each sketch states.

The cited callers read static shape only. `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#keeps a cylinder and a cone between their ends` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#stands one part at five places of a star and shapes every arm alike` have not run on this source. An independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

`src/internal/loft-solid/findMissedLoftPlaces.ts` samples the source parts and uses field readings and distance to output faces to look for uncovered places. A zero count cannot certify that the mesh covers the entire reference surface. The [engine record for c7116010586](https://github.com/samchon/automovie/actions/runs/52928171777/job/163864229312) lists `src/internal/loft-solid/findMissedLoftPlaces.test.ts` as failed, including the case concerning buried surfaces and a cut wall. Correct classification of those places remains unresolved. The record available here does not distinguish failing setup, numerical classification and an incorrect expected result.

- Requested properties: Reviewed and applied. A lone part is lofted once. If its grid bounds a closed body, no distance hierarchy and no triangle list is built. Otherwise the hierarchy comes from the same samples. The distance of the faces is read only when the caller states a tolerance, and then a lone part needs its hierarchy too. No mass is computed.
- Shape construction: Reviewed and applied. [meshLoftGrid](../../../src/internal/loft-solid/meshLoftGrid.ts) keeps the fewest rings and columns whose chords hold every omitted sample within the detail. It then measures the samples inside each cell against its two faces and halves a span of rings that misses one. Everything else is contoured on cells that shrink where the skin turns.
- Spatial queries: Reviewed and applied. The grid stops at its first self crossing, because one is enough to refuse it. The contour prunes the tree for each cell. No case compares the pruned contour with an unpruned one.
- Coupling: Reviewed and applied. Joins and cuts keep their order in the tree. A symmetric tree is contoured on one side and reflected.
- Numerical decisions: Reviewed. The winding follows the volume about the first vertex of a part, so its rounding does not grow with the distance from the origin. `src/internal/loft-solid/prepareLoftSolid.test.ts#a small part far from the origin faces outwards, whichever way its sketches run` places a tube a tenth wide a million away and has not run.
- Approximation: Reviewed and applied. The sampled loft lies within a proved half detail of the cubic one, including turns, tips and corners. On the grid path every omitted sample lies within a detail of the faces that replace it. A contour chooses its cells by estimates, so its faces have no bound by themselves. A caller that states a tolerance learns in `faces` which faces are proved to keep it, and the production caller does so.

[boundLoftFaces](../../../src/internal/loft-solid/boundLoftFaces.ts) proves this from the sides of single places. A line from inside the material to outside passes the surface, also where a join jumps, and every place of a face is near one that was read. A face that fails stays open. The caller can then lower the `detail` of a part. The largest distance read is given apart, as a measured sample.

[meshHumanSurface](../../../../human/src/internal/profile-loft/meshHumanSurface.ts) allows 0.5% of the longest side of the smallest drawing that takes part, and never more than the skin accuracy it was asked for. Both are lengths of the drawing in its own frame. Two paths lead there from the inspection of a region. [meshHumanShape](../../../../human/src/executable/capture/meshHumanShape.ts) meshes a separate pair directly, and any other region through [buildHumanSurface](../../../../human/src/internal/profile-loft/buildHumanSurface.ts). Both hand on the accuracy of the request and keep the finding about open faces, also after the lips are sealed. The finding speaks of the faces before that sealing. The whole body does not take this path, because its skin is built on shared topology.

The proof runs one way, from every face to the surface. It bounds how far a drawn place is displaced, which is the error that the position limit names. It does not bound the other way. A contour sees the surface only between corners of cells on different sides, so a part thinner than its cells can lose its faces. [findMissedLoftPlaces](../../../src/internal/loft-solid/findMissedLoftPlaces.ts) looks for that at places one detail apart on all parts. It counts a place only where the surface is proved to pass it and every face is farther than the tolerance. So `missed` never tells a false gap, and a count of zero is no proof of a full cover. Between two such places, or in the round of a join, a small piece can still be left out untold. Human keeps this count in its face record and makes no finding of it.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#the faces of a joined body that are not open lie within the tolerance of it, across a plane anywhere` compares the proof with two balls. `src/internal/loft-solid/findMissedLoftPlaces.test.ts#a part much thinner than its cells is found where the mesh has none of it` and `src/internal/loft-solid/findMissedLoftPlaces.test.ts#walls that a union buries are not asked for, and the wall of a cut is` check the search. At the consumer, `packages/human/src/internal/profile-loft/buildHumanSurface.test.ts#a local cutter and a tighter millimetre limit each constrain the assembled faces` checks both limits, and `packages/human/src/executable/capture/meshHumanShape.test.ts#an isolated pair reports unproved faces in its original drawing frame` checks the finding. None of them has run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

In `src/internal/loft-solid/readLoftComposition.ts` the last declared child still participates in the gap calculation. The blend returns before updating the accumulated skin or appending that last child for a future gap. Earlier losing skins remain available to later children. This removes one terminal append on a two-child union with both readings present. A failed surface coverage case remains separate from this work count.

Each distinct sketch is lofted once in a call, whatever the number of its places. A lone part keeps its samples when its grid is refused, so its curves are never fitted twice. The shared skin and the contour read the same body.

One call gives one mesh, so nothing is kept for later calls. Every edit of a sketch, place, radius or mirror is read from the arguments, and an undo gives the first mesh again. There is no cache.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#uses grid fast path for single-part mesh and prepareNet, transforms mirrored meshes in place, and matches fresh across edit and undo` compares an edit and its undo with fresh meshes. It has not run on this source, and an independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareDistance](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) prepares the signed distance to one sketch or to a tree, negative inside. A caller gets one number per point in the units of the drawing.

No production code calls it. Human's test instruments measure crowns, joins, toes and noses with it, and the cases here read a ball and a reflected tree. Sketches and trees share the reader of the parts, and no rule depends on what they draw. A static distance belongs to Geometry, and the query computes no contact or load.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#reads the signed distance of a part` passed locally. An independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A single sketch is lofted once and needs no composition. No mesh, section grid or mass is made.
- Shape construction: Reviewed and applied. The curves of each distinct sketch are fitted once, and all of its places read the same samples. Only a loft whose readings would rise too far is sampled again, on a finer grid from the same curves.
- Spatial queries: Reviewed and applied. [nearestLoftTriangle](../../../src/internal/loft-solid/nearestLoftTriangle.ts) descends a box hierarchy and breaks exact ties by the lowest triangle. No case counts its visits against a full scan at this operation.
- Coupling: Reviewed and applied. The tree is read in its order, after one change into the frame of the mirror.
- Numerical decisions: Reviewed and applied. The sign comes from the winding number. [sumLoftSolidAngles](../../../src/internal/loft-solid/sumLoftSolidAngles.ts) takes a distant node as one dipole only where its area `A`, radius `r` and gap `g` keep the omitted angle within `2 A r / g^3`, a share by area of π. It adds these bounds up, and where they reach a half winding it sums every triangle, so the rounded winding number is that of the complete sum. A solid without prepared areas is summed completely. The bound below covers points that change sides next to the surface, because both distances are then small together.
- Approximation: Reviewed and applied. The distance misses that to the cubic loft by one detail at most, but for rounding. Half of it is what a triangle may stray, and half what the reading may rise over it.

[divideLiftedLoftCells](../../../src/internal/loft-solid/divideLiftedLoftCells.ts) retains the greatest absolute edge turn divided by six for triangles with three distinct corner positions. Coincident corners still contribute to the subdivision decision. Reversing the winding negates each normal and preserves the absolute turns. Consecutive cells use the same edge only where the sample indices meet without a crease.

`src/internal/loft-solid/prepareLoftSolid.test.ts#the final division reports the exact rise of all surviving faces in either winding` compares the result with all three edges of every emitted triangle. `src/internal/loft-solid/divideLiftedLoftCells.test.ts#a collapsed triangle can refine the grid without widening the surviving face` separates the two decisions. Both passed locally.

[boundLoftFacets](../../../src/internal/loft-solid/boundLoftFacets.ts) writes each cell of the loft as one polynomial patch. The differences of its control points bound the second derivatives everywhere in the cell, not only at samples. The formula of Filip, Magedson and Markot turns them into the farthest that a triangle strays. [refineLoftParts](../../../src/internal/loft-solid/refineLoftParts.ts) adds samples until every cell keeps half a detail, and [divideLiftedLoftCells](../../../src/internal/loft-solid/divideLiftedLoftCells.ts) does the same for the rise. Both end, because shorter steps always lower both values.

If every place of the triangles moves straight to its place on the loft, a point that is passed on the way is near both surfaces. So the signed distance changes by no more than the farthest move. In a tree this holds for each part. A join has no other law than its rule on these distances.

`src/internal/loft-solid/boundLoftFacets.test.ts#no triangle between samples strays from the loft by more than its cell allows` compares the bound with the loft inside every cell of odd, cornered, turned and closed drawings. `src/internal/loft-solid/prepareLoftSolid.test.ts#every place on the triangles lies within half a detail of the loft at its chart, and no reading rises by more` checks the samples, also where the bound adds some. Both passed locally. Independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation builds one solid per distinct sketch and, for a tree, shares the skin once. The returned function holds them with one set of work arrays. [prepareLoftReadCache](../../../src/internal/loft-solid/prepareLoftReadCache.ts) reserves slots only for repeated solids of that tree. No probe builds or allocates a hierarchy.

`src/internal/loft-solid/prepareLoftReadCache.test.ts#a prepared point compares no unrelated solids and one axis rejects distant places` compares with the ungrouped reader at eight and sixteen distant placements. It passed locally.

The work arrays hold no answer from one probe to the next, and nothing escapes them. An edited drawing needs a new preparation, and the old reader keeps its own solids. No cache outlives the reader.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#builds one distance loft per shared sketch across placements and retained probes` counts the builds. It passed locally. Independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareField

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareField](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) prepares a reader that gives the signed distance, the outward normal, the dominant part and its chart at a point. It suits a caller that has to place points on a joined skin and know which drawing they follow.

Production reaches this reading through `prepareProjection`, which shares the same reader. No production code calls `prepareField` itself. Its cases read a union and a cut of tubes at places anywhere. The dominant part is the one of greatest absolute weight, for any tree.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#returns the world slope and chart of each active union and cut on a placed field` passed locally. An independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One traversal gives all five values of a point. Only parts that weigh in the reading give a normal of their own. No section grid, mesh or mass is made.
- Shape construction: Reviewed and applied. The reader uses the shared skin that the contour uses, so both see the same joins. A seam is unwrapped within the triangle that holds the point. A tip has no share of its own, so the share beside it is that of the line which runs into it.
- Spatial queries: Reviewed and applied. Every later part is searched only as far as it can change the reading. No case counts the visits at this operation.
- Coupling: Reviewed and applied. The normal is the weighted sum of the normals of the parts. Equal weights keep the first part in the reading. The bend of a line at a sketch depends linearly on all of its places, so one solve serves a whole column of patches.
- Numerical decisions: Reviewed and applied. The normal is scaled before it is normalized, so a short slope keeps its direction. Slopes that cancel exactly give a zero normal. A product of slopes that rounding could turn by more than a ten-thousandth of a radian is not used as a normal.
- Approximation: Reviewed and applied. The distance to each part has the proved bound of `prepareDistance`, one detail. The loft at the reported chart lies within half a detail of the place that was read. The normal of a part is evaluated from the loft at that chart and is not interpolated.

[prepareLoftNormals](../../../src/internal/loft-solid/prepareLoftNormals.ts) crosses the two slopes of the cubic loft at the chart. Between two sketches and two points the loft is one polynomial patch, so the slopes come from its control points. The curves over the tips also follow sketches on the opposite side, and those are evaluated at their own places. Only rounding separates this normal from the generating law.

At a tip, in a point that all sketches of a ring share, and where both slopes run along one line, the loft has no steady normal. The reading keeps the mean of the samples there, and the operation says so. A join has no other law than its rule on the readings of its parts, so its normal weighs theirs.

`src/internal/loft-solid/prepareLoftNormals.test.ts#a place inside any triangle has the normal of the cubic loft, which the mean of its corners misses` compares it with difference quotients of the sampled loft. That case and `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#gives the normal of the loft at the chart it reports, on a drawn part and on its reflection` passed locally. Independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Preparation lofts each distinct sketch once and shares the skin once. Every point reads that body. Only earlier occurrences of the same solid are compared, in visit order. Matching places reuse a hit with their own shares. A miss serves a later limit no larger than its own. A wider search may still be needed.

`src/internal/loft-solid/prepareLoftReadCache.test.ts#repeated places retry wider misses and keep frame order and shares at each new point` compares successive probes with fresh, ungrouped reads. It passed locally.

The normals use the curves that the loft already fitted. The bends of a column of patches are solved when a normal first falls in it, and later points in that column reuse them. `src/internal/loft-solid/prepareLoftNormals.test.ts#the bends of a column are solved at its first reading only` counts the solves and passed locally.

The reuse within one tree ends with the point. A new drawing, place, mirror or chart needs a new reader, and the old one keeps its own body. No cache outlives the reader.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#inverts the dominant part's nonuniform chord phases to authored columns` reads both chart modes and passed locally. No case counts builds at this operation. An independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareProjection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareProjection](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) prepares the field together with two queries. `project` lists the walls of the whole tree along a line in order, so a caller can tell sheets and openings apart. `clear` tells whether one part stands alone in a ball, and answers with the field and walls of that part only.

Human places the vertices of its shared surface with it, in [buildSharedHumanSurface](../../../../human/src/internal/profile-loft/shared-topology/buildSharedHumanSurface.ts) and [projectSketchUnion](../../../../human/src/internal/profile-loft/shared-topology/projectSketchUnion.ts). It reads the ordered walls at openings. [admitHumanJoinEdge](../../../../human/src/internal/profile-loft/shared-topology/admitHumanJoinEdge.ts) asks `clear` for the ball round a new edge whose part is known, and reads the whole field where it gets no answer.

[listLoftClearances](../../../src/internal/loft-solid/listLoftClearances.ts) decides from the operations of the tree alone, whatever the parts are named. Every other occurrence counts, including a second place of the same part. A part that is taken away counts as a cut and never as an owner. A part that lies behind the first child of a cutter can only make that cutter smaller, so it does not count.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.clear.test.ts#a ball beside another part, a cut or a gap that skins fill gets no answer, and the far side of the same part does` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.clear.test.ts#a part behind the first child of a cutter only makes the cut smaller and refuses nothing` cover these rules. Both passed locally. Independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The first whole line lofts the tree and reads its section cells without settling the skin. [prepareLoftSearch](../../../src/internal/loft-solid/prepareLoftSearch.ts) builds a sectioned solid's distance tables only when a search needs them. A clear ball lofts its owner alone, and a refusal from the sketch bounds lofts nothing. No mesh or mass is made.
- Shape construction: Reviewed and applied. [boundLoftSketch](../../../src/internal/loft-solid/boundLoftSketch.ts) bounds the loft from its curves without sampling it. The curve at any phase depends linearly on one place of every sketch. Each place leaves its chord by a known amount, so the curves through the points and that amount bound the surface.
- Spatial queries: Reviewed and applied. The boxes hold every sampled triangle, and a point outside all rings is outside the part. A margin covers the rounding and the rise over the triangles. A coordinate gap strictly greater than this expanded reach proves a miss even after rounding, by monotonicity. [projectLoftSections](../../../src/internal/loft-solid/projectLoftSections.ts) clips lines with outward rounding. A child inherits the interval of its parent because the child lies inside it. Each unchanged face would give exactly the inherited bound. `src/internal/loft-solid/boundLoftSketch.test.ts#the box of a ring holds every triangle between its sketches, and its rise holds that of the samples` compares the boxes with all triangles and passed locally.
- Coupling: Reviewed and applied. A ball is clear when every other part is farther than the owner by the width of the join, by the gap that skins fill and by the most that rounds can bring other parts nearer. The joined reading there is the reading of the owner, bit for bit, because `readLoftComposition` hands it on unchanged.
- Numerical decisions: Reviewed and applied. [projectLoftCell](../../../src/internal/loft-solid/projectLoftCell.ts) decides crossings of a line with exact integers. A singular line is flagged as ambiguous. A ball that is not proved clear gives no answer.
- Approximation: Reviewed and applied. A clear ball adds no error to the field. The distance to each part has the proved bound of one detail, and the walls on a line lie within half a detail of the cubic loft. The normal of a part is that of the cubic loft at the reported chart, evaluated by [prepareLoftNormals](../../../src/internal/loft-solid/prepareLoftNormals.ts).

Human uses these normals in three ways. [crossHumanLoft](../../../../human/src/internal/profile-loft/shared-topology/crossHumanLoft.ts) asks for a positive slope along its line, and it accepts a place only where the distance changes sign within its tolerance or an exact wall stands there. [stitchHumanContour](../../../../human/src/internal/profile-loft/shared-topology/stitchHumanContour.ts) and [certifyHumanContour](../../../../human/src/internal/profile-loft/shared-topology/certifyHumanContour.ts) compare the side of a face with the normals at its corners. [refitHumanConnector](../../../../human/src/internal/profile-loft/shared-topology/refitHumanConnector.ts) lays tangents in the planes of the stored normals. No use states an angle that may be missed. An evaluated normal leaves nothing to bound there but rounding.

The certificate is conservative. It allows a third of the diagonal of the largest cell of a ring for the rise, so parts that stand close are refused although they do not touch.

`src/internal/loft-solid/projectLoftSections.test.ts#inherited line limits agree with visiting every cell of curved and collapsed sections` compares the hierarchy with one leaf containing all cells. `src/internal/loft-solid/projectLoftSections.test.ts#a line reads each crossed cell once for both its box and its exact depth` counts twelve coordinates per wall and checks exact depths in both directions. Both passed locally.

The cases named for `prepareField` cover the normal, and `src/geometry/solid/AutoMovieGeometryLoftAssembly.clear.test.ts#a clear ball reads as the whole field does, on both sides of a mirror` covers the ball. They passed locally. Independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One prepared reader lofts each distinct sketch at most once. The field, the lines and the clear balls share these solids, in whichever order they are asked for. The boxes of a sketch and the operands beside an owner are also worked out once, when `clear` first needs them.

The point reader reserves separate ranges for repeated solids. Each point starts with empty ranges. Frame comparisons stay in visit order because a tolerance need not be transitive. On a line, the cell box and the exact crossing use the same four corners. Scratch for these corners and the unsorted transitions lasts for one line. No answers are shared between lines.

During chart construction the final division pass also gives the rise over the surviving triangles. Each edge shared by contiguous cells is measured once along their strip or column. The last edge of a closed row may be measured again at the seam. On the first distance search [sumTriangleDipoles](../../../src/internal/loft-solid/sumTriangleDipoles.ts) uses the same corner coordinates and edge differences to form the winding and projection tables. Each centre still sums original coordinates in face order. A leaf takes one square root of its largest squared radius because the square root preserves order. Projection terms now coexist with temporary slab arrays during preparation.

`src/internal/loft-solid/divideLiftedLoftCells.test.ts#adjacent cells share edge turns only up to the next crease` counts 56 and 208 edge evaluations on grids of four and eight cells per side. Separate cells require 80 and 320. `src/internal/loft-solid/prepareLoftSearch.test.ts#the winding and projection tables read the same corners once before measuring leaf radii` checks both tables on triangles with known area and radius. It counts 18 coordinate reads per triangle including the radius, excluding slab work. The separate projection pass needs nine more. Both controls passed locally. The completed wearer remains unverified.

At the same 1,388 lines and 3,000 point calls of the registered woman, the outward divisions went from 4,195,962 to 2,139,456. Both walks reached 49,358 cells and solved 29,016 exactly. Comparisons of cache entries fell from 17,048,024 to 155,864 with the same 1,008 matches. The coordinate test avoided 309,441 solid reads. These are counts from the guide, including work it demanded while settling the skin. They give no timing or result for the finished wearer.

The reader belongs to one tree, mirror and chart. It keeps nothing for another request, and it ends with its caller. A changed drawing needs a new reader, and the old one keeps its answers. The order of calls changes when a part is lofted, and it changes no answer.

The first whole reading or line still lofts every part. Human reads whole lines at the head before the limbs, so there a clear ball saves the search through the other parts, but no loft. [divideLoftIntervals](../../../src/internal/loft-solid/divideLoftIntervals.ts) takes the same solved rows as the facet bounds and samples. [prepareLoftNodeSlabs](../../../src/internal/loft-solid/prepareLoftNodeSlabs.ts) projects each visited vertex at most once per node, preserving the extrema even when several faces share a corner.

[shareLoftSkin](../../../src/internal/loft-solid/shareLoftSkin.ts) lists the surroundings on the first whole field call. It settles the shares of a part when [readLoftComposition](../../../src/internal/loft-solid/readLoftComposition.ts) accepts a hit. Earlier places of that solid run first so the same reflected place supplies the answer whichever side is read first. The reader releases the adjacency graph after the last place of each solid. A line reads the original tree even after a field call.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.clear.test.ts#whole lines use the placement once without settling any joins and keep the same walls after a field read` counts placement reads and compares a cut in both orders. `src/internal/loft-solid/shareLoftSkin.test.ts#point queries settle only reached solids and keep the first reflected placement even when read last` compares mirrored and asymmetric joins with eager settlement. The controls in `src/internal/loft-solid/prepareLoftSearch.test.ts`, `src/internal/loft-solid/prepareLoftNodeSlabs.test.ts` and `src/internal/loft-solid/prepareLoftSolid.test.ts` count position reads on a missed line, a sloping fan and repeated outlines.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.clear.test.ts#a refusal lofts nothing, a clear ball lofts its owner alone, and the order of calls changes no answer` counts the lofts in both orders. These controls passed locally. Independent review is outstanding.

The registered Human guide built 82 grids once each. Its first line crossed the head and nose with zero distance tables and zero settlements. Across 1,437 lines and 3,151 point readings the guide required 73 distance tables and 35 settlements. Of 92,474,955 corner visits, 26,310,683 required a projection. The previous preparation projected every corner before the first line. The count ends at the start of the contour and establishes no result for the finished wearer.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.prepareNet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.prepareNet](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) returns the mesh of a tree and the same vertices written as places on its parts. `carry` can then move that net to other sizes. The net records the plane, layout and winding that `carry` compares.

Any tree that `mesh` accepts gives a net. Geometry owns the static relation between the sampled mesh and the charts of its parts. The same construction serves an isolated drawing and repeated placements of a joined drawing.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One cut gives both results. A lone part keeps its triangles and their projection terms and builds no distance hierarchy, because the net only places vertices on them. A stated tolerance for the faces needs the hierarchy. The numbers of the drawing are saved only for more than one part. No mass is computed.
- Shape construction: Reviewed and applied. The cut is the one of `mesh`. A lone part takes its own grid, and other trees are contoured once.
- Spatial queries: Reviewed and applied. [prepareLoftSkinNet](../../../src/internal/loft-net/prepareLoftSkinNet.ts) bounds a range of stands using the greatest join width and detail. Three times the width plus four times the detail increases with both. Adding the rise in the same order as the leaf test preserves boundary candidates. A rejected range of k stands skips k leaf tests and keeps the surviving order.
- Coupling: Reviewed and applied. The net and the mesh come from the same body, so their vertices and owners agree.
- Numerical decisions: Reviewed. The plane is compared as an exact frame, and the winding of every part is stored. No case covers a near tie between two owners.
- Approximation: Reviewed and applied. The places lie on the sampled loft, within a proved half detail of the cubic one. The faces between them are those of `mesh`. A caller that states a tolerance learns in `mesh.faces` which of them are proved to keep it, and can lower the `detail` for the open ones.

The proof is the one of [boundLoftFaces](../../../src/internal/loft-solid/boundLoftFaces.ts) and reads the same body as the net. It holds for the sizes of this tree. `carry` moves the vertices, so it takes a tolerance of its own. The proof runs from the faces to the surface. Places of the surface that were found without a face near them are counted in `missed`, which proves no full cover. Without a tolerance the result makes no claim about faces.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.net.test.ts#a carried net tells faces that cut across a bend although all of its vertices lie on the tube` asks about a net before and after it is carried. `src/internal/loft-solid/boundLoftFaces.test.ts#a face beside the surface is proved by where the material ends, and one that no surface lies near is open` covers both sides of the surface and an inner wall. Neither has run, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The mesh and the net come from one body and one cut. Each distinct sketch is lofted once, and the net indexes the tree once for its rims, owners and walks. Two separate requests would cut twice.

[listLoftStandsFromParts](../../../src/internal/loft-net/listLoftStandsFromParts.ts) prepares one chart, row table and face index per distinct solid. For q vertex and crossing queries reaching p distinct unordered pairs, `reachOf` asks the tree for p join widths instead of q. Each pair uses the same common ancestor and larger detail in either order. [prepareLoftTreeIndex](../../../src/internal/loft-net/prepareLoftTreeIndex.ts) climbs to that ancestor once for a pair and keeps the branch, so the side and the join width of one pair share one climb. The sparse table lives only during preparation and can grow to all pairs for overlapping boxes.

The net is a value of the caller. A compatible `carry` needs no new cut. A changed layout needs a new net. No cache outlives the call.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#uses grid fast path for single-part mesh and prepareNet, transforms mirrored meshes in place, and matches fresh across edit and undo` compares an edit and its undo with fresh results. It has not run on this source, and no case counts the hierarchies that a lone part avoids. An independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reduce

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.reduce](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) drops sketches and points of a drawing that the remaining curves hold within a tolerance. The caller states what must stay: pins, reflected pairs, landmarks of a given prominence and slack where no skin shows.

Corners and landmarks come from the shape of the drawing. No rule names a body. No production package calls it. `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#drops sketches and points that the loft through the others holds` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#drops reflected points in pairs and keeps pinned ones` are callers. They have not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Points are tested only on the sketches that stay. The result is measured at the original points alone. No mesh, hierarchy or mass is made.
- Shape construction: Reviewed and applied. The curves are those of the loft, over both tips or round a ring. A reflected drawing drops its sketches in pairs, and `src/geometry/solid/AutoMovieGeometryLoftAssembly.reduce.test.ts#an even number of reflected sketches goes in pairs, also the two in the middle` checks the middle pair. Corners and turns stay, so the reduced loft breaks where the original does.
- Spatial queries: Reviewed and applied. The way between the sketches and points that stay gives a guess at the closest place on the reduced loft. At most eight steps along the tangent plane improve it. No surface is searched.
- Coupling: Reviewed and applied. Each step drops the group that deviates least and measures it again before it goes. This greedy choice can keep more samples than the smallest set.
- Numerical decisions: Reviewed and applied. A negative tolerance is refused, and infinity sets no limit. A search that finds no place near enough counts as a miss, so it can keep too much and never too little.
- Approximation: Reviewed and applied. The loft through the result passes every original point within twice the tolerance and twice its slack, also a dropped point of a dropped sketch.

[holdsLoftPoints](../../../src/internal/loft-solid/holdsLoftPoints.ts) evaluates the reduced cubic loft itself, without samples or triangles. Any place on it is at least as far from a point as the closest one, so a place within the limit proves the limit. [reduceLoftSketch](../../../src/internal/loft-solid/reduceLoftSketch.ts) returns only a result that passes at every point. Otherwise it repeats both passes with a half, a quarter and an eighth of the tolerance, and at last returns the whole drawing, whose loft runs through all of its points.

The source settles this clause. `src/geometry/solid/AutoMovieGeometryLoftAssembly.reduce.test.ts#the loft through what stays passes every point of the drawing within twice the tolerance, also over a corner, a turn or a ring` measures the limit at every point. `src/geometry/solid/AutoMovieGeometryLoftAssembly.reduce.test.ts#without a limit the fewest sketches and points stay beside those that have to, and without a tolerance all that count` reads both ends of the tolerance. `src/geometry/solid/AutoMovieGeometryLoftAssembly.reduce.test.ts#where the loft breaks at a turn, less is dropped than the smooth curves allow, and nothing where no share of the tolerance holds` forces repeated passes, once until a sketch stays and once until the whole drawing does. None of them has run, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call measures the skin of the drawing once and uses it for both passes, also when they repeat with a smaller tolerance. The curves round the sketches of a result are fitted once for all points that are measured on it. The queue keeps the cost of every group, and only the cheapest group is measured again after a removal. Costs only grow as samples go, so the other entries need no new look before they come first.

The places of the samples that stay are settled once more at the end, without a tolerance, because the trials stop as soon as they reach theirs. Nothing is kept after the call, so a changed pin or slack gives the same result as a fresh call.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#verifies reflection, turns, reduce, carry reuse and prepareDistance pruning boundaries with edit/undo parity` compares an edit and its undo. It has not run on this source, and an independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.reflection

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.reflection](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) turns a plane into the place of a reflected part, so both sides can share one sketch. The plane may stand anywhere and its normal may have any length that can be normalized.

Human reflects its paired parts with it, in [composeHumanSkin](../../../../human/src/internal/profile-loft/composeHumanSkin.ts) and [projectSketchUnion](../../../../human/src/internal/profile-loft/shared-topology/projectSketchUnion.ts). The operation knows nothing of a body. `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#reflects a part and a whole body across a plane anywhere` uses an oblique plane. It has not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The result is three axes and an origin. No part is lofted or copied for it.
- Shape construction: Reviewed and applied. The place is the reflection p - 2 n (n (p - o)) written as a frame. The mesh reverses the faces of a reflected part.
- Spatial queries: Reviewed and not applicable. The plane gives the answer directly.
- Coupling: Reviewed and applied. One unit normal gives both the axes and the origin, so they cannot disagree.
- Numerical decisions: Reviewed and applied. A normal without a direction throws a `RangeError`. Nothing else is decided.
- Approximation: Reviewed and not applicable. The formula is exact but for rounding.

The formula settles this clause in the source. The cited case has not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The place is a small value of the caller. A tree uses it for any number of parts, and all of them share one loft of their sketch. The operation reads the plane alone, so a changed plane needs one new call and an undo gives the same numbers again. Nothing is kept inside.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#joins a part with its reflection into one closed body` shares one sketch between both sides. It has not run on this source, and an independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.sample

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.sample](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) gives the places of the cubic loft at chosen stations and turns. A caller that knows the charts gets the points without a mesh. The chart is the one that the mesh and the field report.

It takes any sketch, open or closed into a ring. No production package calls it. `src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts#a sparse chart follows the new chords through both tips, the seam and a change of axis` and `src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts#a closed loft through corners continues across its last station` are callers. They have not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. An empty request prepares nothing. Otherwise one or two curves are solved for each distinct turn, whatever the number of its stations. No surface is built.
- Shape construction: Reviewed and applied. The points come from the cubics that define the loft.
- Spatial queries: Reviewed and applied. A turn finds its interval by halving the ordered phases. No surface is searched.
- Coupling: Reviewed and applied. A column needs a second curve only between points of different turns.
- Numerical decisions: Reviewed and applied. An odd list and a place outside the sketch throw a `RangeError`. A turn of one is the turn of zero, and the tips are returned exactly.
- Approximation: Reviewed and not applicable. The curves are evaluated and not fitted, so only rounding remains.

[sampleLoftCharts](../../../src/internal/loft-solid/sampleLoftCharts.ts) settles this clause in the source. `src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts#an uneven tube recovers its own grid in mesh order without dividing the loft` has not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call prepares the curves of the sketch once. Repeated turns share their column, and repeated pairs share their point. The result keeps the order of the request.

The curves end with the call, because a sketch is cheap to prepare beside a batch and a caller can put all of its places in one batch. An edited sketch is read afresh, so an undo gives the first points again.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.sample.test.ts#sample prepares sketch curves once per batch across N and 2N chart pairs with edit/undo parity` counts the preparation. It has not run on this source, and an independent review is outstanding.

- satisfied: true

# src/geometry/solid/AutoMovieGeometryLoftAssembly.ts#AutoMovieGeometryLoftAssembly.turns

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[AutoMovieGeometryLoftAssembly.turns](../../../src/geometry/solid/AutoMovieGeometryLoftAssembly.ts) gives the places of a part that repeats evenly round an axis. The axis may stand anywhere, and the first place is the drawn one.

The result suits spokes, petals or any other ring of equal parts, and all of them share one sketch. No production package calls it. `src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#stands one part at five places of a star and shapes every arm alike` is a caller. It has not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A count of n gives n frames and builds no shape. The first place needs no trigonometry.
- Shape construction: Reviewed and applied. Each place is one rotation. It keeps the winding of the part.
- Spatial queries: Reviewed and not applicable. The number of a place gives its angle.
- Coupling: Reviewed and applied. One sine and cosine give both the axes and the origin of a place.
- Numerical decisions: Reviewed and applied. A count that is not a positive integer and an axis without a direction throw a `RangeError`. The share 1 - cos is formed from the squared sine where the cosine is positive, so it loses no digits near a whole turn. Two cross products give the offset of the pivot, so a long way along the axis is never subtracted.
- Approximation: Reviewed and not applicable. The rotation is evaluated from its formula.

[turnAboutAxis](../../../src/internal/loft-solid/turnAboutAxis.ts) settles this clause in the source. No case holds a pivot far along the axis. The cited case has not run on this source, and an independent review is outstanding.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call normalizes the axis and forms the pivot offset once for all places. The places are values of the caller, and every part that uses them shares the loft of its sketch. A changed count or axis needs one new call, and an undo gives the same list again. Nothing is kept inside.

`src/geometry/solid/AutoMovieGeometryLoftAssembly.test.ts#verifies reflection, turns, reduce, carry reuse and prepareDistance pruning boundaries with edit/undo parity` compares an edit and its undo. It has not run on this source, and an independent review is outstanding.

- satisfied: true

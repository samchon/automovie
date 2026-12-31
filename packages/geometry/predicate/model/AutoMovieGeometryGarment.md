# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.measureThickness

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`measureThickness` gives the full thickness of a sewn cloth at each flat triangle, with the greatest one and the mean number of plies. `src/internal/garment-cut/measureGarmentThickness.ts` reads the cut alone. Physics uses it for contact in `wearGarment.ts`, `writeGarmentSheet.ts` and `levelGarment.ts`, and Physics for its placement in `packages/physics/src/internal/dressing/placeDressingLayers.ts`. Two pieces that share a sewn point keep their own fabric and plies.

`src/model/AutoMovieGeometryGarment.test.ts#measures full thickness in triangle order from the panel and corner plies` compares each face at three scales and in both orders of the pieces. It would fail if a face took the fabric of its neighbour. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A cloth without faces, or of one fabric without folds, gives its base thickness and no table. No shape is built and no mass summed.
- Shape construction: Reviewed and applied. The faces of the cut are measured as they are.
- Spatial queries: Reviewed and inapplicable. The first corner of a face names its piece.
- Coupling: Reviewed and applied. Thickness, plies and the greatest value come from one pass.
- Numerical decisions: Reviewed and applied. No sign is decided. A sum of plies that exceeds the range is taken again in quarters, so a representable mean stays one. A thickness that itself exceeds the range is given as infinite.
- Approximation: Reviewed and applied. The number of plies is linear over a face, so the mean of its corners is exact at its middle. Elsewhere on the face it differs, up to the difference between the corners.

`#shares a band across a bent rim and keeps the two local ply means` and `#keeps a representable ply mean and exposes overflow of the finished thickness` compare with values worked out in the case. `#garment thickness touches only requested panels and three plies per face` expects three reads per face for 8 and 16 faces and none for an empty cloth.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The table of other fabrics lives for one call and the list of faces only from the first face that differs. F faces take 3F reads of plies, and the names of the pieces are read only where a fabric differs. Nothing is kept.

Cases still due: a fabric and a ply that are changed and changed back, compared with fresh results.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.heldParticles

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`heldParticles` lists the points of a cloth that a waistband or another hold keeps, with their distance below the rim. `src/internal/garment-cut/heldGarmentParticles.ts` finds both ends of each held rim segment and, for a hold with a depth, the points beside it on the flat piece. Physics and Human hold the cloth there. A rim comes before a band, and a later hold decides where two bands meet.

`src/model/AutoMovieGeometryGarment.test.ts#holds both ends of a named rim and precisely its band on the originating chart` would fail if a point just outside the depth were held or one on it were not. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without holds nothing is read, and holds without a depth read only the rims.
- Shape construction: Reviewed and inapplicable. Existing points are chosen.
- Spatial queries: Reviewed and applied. The rim segments of a piece form one search tree, or one list for a single point. Boxes beyond the deepest hold are left out. Of two equally near segments the first counts, and the distance is the same.
- Coupling: Reviewed and applied. Holds with different depths on one opening share the distances.
- Numerical decisions: Reviewed and applied. The depth is included. Where one opening has several depths, each is compared with the exact square of the distance, because the rounded distance can fall on the wrong side of a smaller depth.
- Approximation: Reviewed and applied. Distances are measured to the drawn rim, which follows a curved edge by its chords.

The case runs from 1e-180 to 1e180 metres. `#garment holds group rim ends once in declaration order and retain the rim over a later band` expects one read of each rim name for 8 and 16 holds.

Cases still due: a point next to the depth on either side with two depths on one opening, two equally near segments, and the visited boxes and segments compared with a full scan.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One pass over the rims serves all holds. For H depths on one opening with R points, at most R searches are made instead of H times R, and one tree per piece. All of it ends with the call.

Cases still due: the count of trees and searches for several depths, and a depth that is changed and changed back.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.install

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`install` registers the cutting of a garment as one query, so that a pattern alone and a dressed person share it. `src/internal/garment-cut/installCut.ts` registers the query and `src/internal/garment-cut/cutGarment.ts` answers it from the garment and the measured sections and named joints of the wearer. `src/internal/model-runtime/modelCut.ts` and `packages/compiler/src/internal/session/dressing/dressingCuts.ts` project only the requested joints. A stand-alone surface supplies its own coordinates. A rig supplies neutral landmarks for drafting. Placement and carrying use the selected stance. The section and formula inputs enter the same cut query. Compiler owns the session and the reuse, and the solving of the cloth stays with Physics. No rule names a garment or a wearer.

`sectionNames` lists the sections that a garment reads, through `src/internal/garment-cut/collectSectionNames.ts`. `GarmentPlacement` in `src/model/AutoMovieGeometryGarmentPlacement.ts` offers `prepareGarmentRing`, `frameGarmentPart`, `placeGarment` and `wrapGarment` of `src/internal/garment-wear` for laying a cut on a body.

`src/model/AutoMovieGeometryGarment.test.ts#garment cuts register once and reuse finished topology through spacing and pose edits` would fail if registering cut anything or a refused garment lost its findings. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Registering cuts nothing. A garment without a density is drafted flat and not sewn. The mass of a solid is taken from its statement, and the volume counts only with a density.
- Shape construction: Reviewed and applied. Only pieces that stand are drafted and sewn. While a length is fitted, a piece draws again only the points, runs, inner darts and openings that read a changed value. The volume of a solid is that of its built shape.
- Spatial queries: Reviewed and applied. The nearest place for a seam or a site is looked up on the lines of its piece. A place at a way along a line is found by halving over the chords, which are measured once per line. A point of a drawn line finds its twin in a grid whose squares are twice as wide as the distance to meet, so nine squares hold every candidate, and the first point stays the one that is taken. `cutInnerEdges.ts` compares each stretch of a drawn line with every point of the piece to find where it is divided. A product that needs no root leaves out a point twice as far from the line as the distance to meet, so few need their distance. The grid cannot serve here. Its squares are about 4e-12 of the pattern wide, so one stretch would cross far more squares than a piece has points. `laneGarmentOutline.ts` halves over the lanes of an outline. The reach of a ring in `layGarmentRing.ts` adds up the way from the seat for each point, because the outlines widen differently along each way round. `cutGarmentRing.ts` asks a tree of boxes over the faces of a part by the plane of each section, because the sections of a bent part tilt and no single height sorts the faces. `prepareGarmentCrossings.ts` bounds the heights in a box by the rounded steps that give the height of a point, and each step grows or falls with each coordinate alone. So no crossed face is left out.
- Coupling: Reviewed and applied. The unknowns of one fitting are solved together and separate fittings one after another. A fitting that cannot be drawn with its starting values fails alone, and the later ones go on.
- Numerical decisions: Reviewed and applied. Stated masses, densities and lengths are compared with zero and refused where they are not positive. A length that exceeds the range is told as undecided. The faces of a piece are chosen by exact signs. `sewPanels.ts` weighs each face and `cutPlace.ts` divides by it with `measureDoubledPlanarArea`, whose sign is that of the exact triangle and whose value is that area rounded once where the plain product is uncertain. So a face that is narrower than the rounding of its products keeps its mass. A mass that itself rounds to zero or exceeds the range is refused.
- Approximation: Reviewed and applied. Curves are drawn by chords within the spacing. `fitPanels.ts` accepts a fitting only where each length is within 2e-12 of itself from its target, and measures all lengths again after the last fitting. Any other fitting is told as a fault. Where two parts of the body meet, `wrapGarment.ts` keeps a point on the side of its own part. Half the distance of two cloths to the border holds as far as the shares of both parts change evenly over it. In any case the distance is at least that half times the slope of the difference of the shares over the sum of the greatest slopes, because no distance to a line grows faster than the way. A part whose own line is nearer to the border than that gets the place on its line. This place is only where Physics starts, and its contacts decide the final one. `cutParameter.ts` finds a point at a length or a share of a curve from lengths that `integrateCubicSpeed64` measures with a proven bound. A quadratic curve is raised to a cubic one first, which keeps its shape. A point is returned only where its miss, the bounds of all lengths that led to it and their rounding together stay within the tolerance. That tolerance is 1e-12 of the control polygon for a stated length. For a share it is 1e-5 of the curve, or that of a length where it is larger. A last short step is not measured. Its error is bounded by the largest change of the speed.

`src/internal/garment-cut/evaluateFigures.ts` takes an XYZ distance with scaled binary64 hypotenuse, signed slope by the declared axes with atan2 in degrees, and ordinary arithmetic in operand order. Both endpoints are looked up even after one fails. `src/internal/garment-cut/wearerFigures.test.ts#a symbolic dart follows the measured joint triangle at different proportions` checks the 3–4–5 and 5–12–13 triangles and opposite signs of slope. The case `#nested missing landmarks retain each occurrence and both endpoint paths` checks repeated failed expressions, an inherited property name, a singular projection and an unrelated valid root. These controls have not run.

A piece that cannot be drawn with the last values leaves no cut at all. The faults of the fittings are then told beside that of the piece.

These repairs are in the source, and their cases are still due:

- `cutOutline.ts` counted a place that two allowances close between them as cloth. Its border is now a clockwise cut line in `pockets` of the outline, and `cutArea` leaves the place out. A border that cannot be extracted is refused with its own reason.
- `fitPanels.ts` took its differences forward only, so a start at the edge of what a piece can be drawn with lost the whole cut. It now takes the difference downwards where only that can be drawn. A fitting without a drawable start or difference is told and keeps its values.
- Two solids could give two parts the same name, such as the second form of `button` and a solid `button.1`. The later one is now told and left out.
- `wrapGarment.ts` stopped the search for a border after 16 steps, wherever it stood. It now goes on by halving until the place is settled.
- `cutPlace.ts` handed all faces of a piece to one call, which fails for a fine mesh. It now goes through them.
- `draftPanel.ts` let a point at the very end of a curve share the record of the landmark there. That landmark then lost its own place on another curve, and a run along that curve was refused. The point now has a record of its own.

`src/internal/garment-cut/cutGarment.test.ts#report independent authored limits in declaration order before drafting invalid pieces`, `#a solid that cannot be had is told and left out, and the rest is cut`, `#a solid derives its mass from bulk density and built shape volume, and reports missing or dual weight inputs` and `#fitted nonlinear seam converges within cutStitch near tolerance without ease mismatch` cover the cut. `src/internal/garment-wear/wrapGarment.test.ts#brackets the border between two adjacent legs within apart/64 without 24 fixed halvings` bounds the calls of the search. `src/internal/garment-wear/placeGarment.test.ts#a panel placed once stands at the same bits as each of its points placed alone, in the garment and in a part` compares placements. `src/internal/garment-cut/cutOutline.test.ts#trims concave swallowtails when a tight concave curve or notch folds under allowance` has a slot that the allowances fill, and none that they close at its mouth. `src/internal/garment-cut/sewPanels.test.ts#weighs a face that is narrower than the rounding of its products` compares the mass of a pierced piece with its area at three scales, beside a hole that touches the outline and one that passes it. `src/internal/garment-cut/cutPlace.test.ts#reads the direction of a site on a face that is narrower than the rounding of its products` compares a direction with one solved by hand.

The work follows from the inputs. S places on a line of N points take N chords and S log N comparisons instead of S N chords. A section of a part reads the boxes along its plane and the faces that it crosses instead of all faces. A point of a drawn line reads nine squares instead of all points. An unknown of a fitting draws the steps that read it instead of the whole piece. A trial of `fitPanels.ts` also draws only the runs that the lengths of the fitting name, through `measure` of `draftPanel.ts`. It draws the named pieces whole at the start, and again for a trial that passes the residual test, before that trial is accepted. For S stretches of drawn lines and P points, dividing the lines still takes S P products, as finding their crossings takes S S. `prepareCutStation.ts` measures the chords of a line once and gives its whole length with its places, so `draftPanel.ts` does not measure a run again for that length. `draftPanel.ts` groups the darts of a piece by their run once, so R runs and D darts take R + D visits instead of R D.

`src/internal/garment-cut/cutParameter.test.ts` limits the roots taken for a curve that starts without speed, for a smooth arch and for a cusp. It has not run on the present source. A count by hand from the source stays below each limit.

Cases still due: one for each of these repairs, among them a slot that narrows at its mouth with the area of the place as an independent number, a fitting that starts at the upper end of what its piece can be drawn with, one that starts beyond it beside a sound fitting, a run along a curve from a landmark at which another curve starts, and the faces read for N and 2N sections of a bent part against a full scan. Due too are the chords measured for N and 2N places on one line, the points compared for N and 2N points of drawn lines, and the lanes read for one place, each with the same places as a full walk. A wrapped point beside a border whose distance is known is due as well.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Geometry keeps no cut. The registered query hands garment, sections and the requested joint coordinates to Compiler. `collectSectionNames.ts` visits each expression object once with one local seen set. `evaluateFigures.ts` reuses only successful subexpressions within the cut, so a missing name at two paths still produces two findings. Unread joint changes cannot change this cut key. The rest of the dressing still depends on its carrier surface. `placeGarment` prepares each used piece and each asked ring once per call, and `src/internal/garment-wear/placeGarment.test.ts#placeGarment reads placement turns O(P) invariant from N to 2N vertices with +1 panel control` would fail if the turns were read per point. The tree over the faces of a wrapped part is built once for each surface, serves all sections of that part and ends with the call.

`fitPanels.ts` keeps one drafting per piece for the length of one cut. `prepareCutStep.ts` keeps the last result of each step with the figures and landmarks that it read, and makes it again when one of them is another. A step that fails keeps nothing, so its fault is told each time. An unknown that is moved for a difference and moved back draws its own steps twice and the others not at all.

Where an overlay, a fold, a seam or a closure cannot be sewn, the garment is sewn again without it, which can move stations on the pieces that it touched. `sewPanels.ts` prepares the sewing once per cut, and `cutTriangles.ts` keeps the faces of each piece with the stations, drawn lines and spacing that they were made from. The faces of a piece are made again only where one of these is another number. So a garment with K such faults lays its seams K + 1 times, drafts its pieces once and divides an untouched piece once. A piece that cannot be divided keeps nothing. All of this ends with the cut.

Cases still due: the curves sampled for N and 2N runs that a fitted unknown does not reach, a changed presence of a run, a comparison with charts that are drawn afresh, and a garment with one faulty fold among N and 2N pieces, with the divided pieces counted and the cut compared with that of the garment without the fold.

The public case replaces the registry by a stand-in that runs every request, so it cannot show a reuse by Compiler. Also due: a changed section, an unread field and an undo through the real session.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.coarsen

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`coarsen` takes a sewn cut and a larger spacing. It gives the same garment as a coarser mesh and tells for each point of either mesh where it lies on the other. `src/internal/garment-cut/coarsenGarment.ts` sews the stitch lines of the cut again with `sewPanels.ts`, places the sites with `cutPlace.ts` and relates the two meshes with `placeGarmentParticles.ts`. Corners, folds, overlays, closures and sites stay those of the garment.

Dividing a pattern and relating two meshes of it is part of cutting a garment, which Geometry owns. No motion, contact or force is read, and solving either mesh stays with Physics.

The result depends on the pattern and the spacing alone. A flat pattern, a spacing that saves no point and one that loses an opening are refused by what the meshes have. The least number of points around an opening is three, because two lie on one line. `src/internal/garment-cut/coarsenGarment.test.ts` runs a straight sheet, a sleeve that is sewn to a tube and a sheet with a curved hem through the same operation.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A flat pattern is refused before sewing. The two transfers are made only for an accepted mesh. The masses of the points are needed to tell whether it is coarser.
- Shape construction: Reviewed and applied. The pieces are sewn from their stitch lines, so a curved hem stays within its chords. An opening keeps at least three points.
- Spatial queries: Reviewed and applied. A search tree per piece finds the nearest face, and another the nearest side for a point on the outline, so a hem never leaves the hem. Of two equally near ones the first counts.
- Coupling: Reviewed and applied. The copies of a sewn point share its place evenly. The two meshes are not solved together here.
- Numerical decisions: Reviewed and applied. Nearness is decided from exact squares where rounding leaves it open. The coarser faces are weighed as in `install`, with the sign of their exact area.
- Approximation: Reviewed and applied. A curved hem leaves its place by no more than its chords do. A point that is carried over lies at the nearest place of the other flat mesh, with the shares of one face or one side. The result states these places and no solved shape. How far a coarse solve leaves the full one is for the solver to bound.

`src/internal/garment-cut/coarsenGarment.test.ts#places every particle of a straight sheet at its own place both ways`, `#keeps a sleeve's hem on the hem and its seam on the seam`, `#departs from a curved hem by no more than the curve leaves its chords` and `#refuses a spacing that is no coarser, one that loses an opening, and a pattern that is never sewn` compare places, masses and refusals.

Cases still due: the visited faces compared with a full scan.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each outline is found once and serves both transfers. A piece gets a tree only where a point asks for it, once per direction. Nothing is kept after the call. The public garment case coarsens at widths 1, 2 and 1 and expects the first result again.

Cases still due: the count of trees.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.prepareFinish

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareFinish` prepares the drawn surfaces of cloths that are worn together. `src/internal/garment-finish/finishGarments.ts` divides the solved faces along their curve, keeps the cloths apart and closes free edges with a round lip. Human uses it in `prepareHumanOutfitFinish.ts`. The solved cloth stays as it is and remains what Physics reads.

`src/internal/garment-finish/finishGarments.test.ts#keeps two cloths on their sides where their curves would cross` and `#draws no point of a cylinder farther from it than its curve allows, and none of the solved ones elsewhere` would fail if cloths crossed or solved points moved. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Faces, flat places and seams are fixed at preparation. Without divided faces, or where nothing bends, the cloths are not compared. No mass is needed.
- Shape construction: Reviewed and applied. A lip has as many faces as its tolerance needs at the thickest edge. The solved points come first and keep their places.
- Spatial queries: Reviewed and applied. Two surfaces that do not cross are nearest at a point of one and a face of the other or at two edges, so `partGarmentDrawings.ts` compares both kinds. Each point and each edge gets a box of half its thickness and its bend, rounded outward. Faces ask a tree of the points, and edges a tree of the edges. No pair outside these boxes can come too near. What is found is taken in its own order, so a kept tree gives the same moves as a new one.
- Coupling: Reviewed and applied. Moves that keep pairs apart are applied one after another, at most once per binary place between the greatest bend and the tolerance. `limitGarmentBends.ts` then measures the real distance and side of each moved pair, because the moves are exact only along the way between the solved places. A pair that is too near halves the moves of its points, and only pairs of these points are measured again. A group that is not clear after the same number of rounds keeps moves of at most half the tolerance.
- Numerical decisions: Reviewed and applied. The distance of a point near its limit is taken from the exact nearest place on the face. Edges that touch have no side and state no pair.
- Approximation: Reviewed and applied. The tolerance bounds the round of a lip. No compared pair comes nearer than half of both thicknesses, or than the solved cloths are, less the tolerance and rounding. Neighbouring faces of one cloth that meet within its thickness are not compared. This follows from the measured distances and, for the last groups, from the fact that two features come nearer by at most the sum of their greatest moves. The lip of an edge stays within half the thickness of its plies from the edge, and an edge keeps that room from other cloths. The solved points state no surface between them. The division defines it, keeps these points and is as fine as the asked number of levels.

The number of chords of a lip comes from the arc sine of the root of half the tolerance over the radius, which keeps the digits of a small tolerance. No number of flat faces reaches a round, so the tolerance has to be positive. A cloth with a free edge and another tolerance is refused with a RangeError, as the documentation of the function states.

`src/internal/garment-finish/finishGarments.test.ts#makes an edge as thick to the inner side as half of its plies, and closed but for its last line`, `#misses the round of an edge by less than the tolerance` and `#sizes lip turns from both free-edge endpoints even when the thickest point only appears as the second endpoint` state the depth of an edge in millimetres from the thickness and number of its plies. `#keeps the lip of a hem with three plies out of the cloth below it` measures the height of each lip vertex over the drawn faces of a second cloth, whose curve alone would rise through the hem. It would fail if a lip reached deeper than half of its plies or a hem kept only the room of one ply. `#shades two sewn pieces as one surface` compares the normals.

The compared pairs are those whose boxes meet, and their number grows with the cloth that lies near other cloth. A full comparison takes the product of all points and faces and that of all edges.

These repairs are in the source. The cases of the first two are still due:

- Only points were compared with faces, so two edges could cross between their ends. Edges are now compared too.
- The distance was checked along the way between the solved places alone. A tilted face could come nearer than that told. The real distance now decides.
- The lip of an edge with several plies reached deeper than the solved cloth leaves room for, by half a thickness for each ply after the first. It now ends at half the thickness of the plies.

An edge whose plies meet its own cloth keeps the thickness of one from it, because the plies are that cloth.

Cases still due: two edges that cross while all points are clear, faces that tilt toward each other, a hem of several plies that comes near its own cloth, a tolerance of zero with and without a free edge, a tolerance so small that one less its share loses digits, the visited boxes and compared pairs of N and 2N points against a full comparison, two far cloths without a pair, and the clearance of the finished positions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation serves all poses of a cloth. The tree over the points and that over the edges are built at the first pose that bends, and their boxes are fitted again in place at later ones, so P poses take two builds. Each edge is listed once at preparation. The order of points, edges and faces stays.

`src/internal/garment-finish/finishGarments.test.ts#precomputes lip incidence and radii so place avoids rescanning interior faces and stacks` counts the reads. The public garment case places and shades at depths 0, 0.25 and 0 and compares with fresh preparations. It cannot tell a fitted tree from a new one.

Cases still due: the count of trees over several poses.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.resolveSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`resolveSite` tells where a site lies while some closures are shut, such as a button on a placket. `src/internal/garment-cut/resolveGarmentSite.ts` takes the last stop in the declaration whose closure is shut. A mouth, and a site without such a stop, stay where they are. Kinematics reads it in `garmentSites.ts`.

`src/internal/garment-cut/cutGarment.test.ts#a site with stops moves with its solid to the last shut closure, and unknown stop closures are left out` would fail if the order of the shut closures decided. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only names are read. A mouth or a site without stops is given back at once.
- Shape construction: Reviewed and inapplicable. No surface is made.
- Spatial queries: Reviewed and inapplicable. Names decide.
- Coupling: Reviewed and applied. Points, shares and direction are taken from the same stop.
- Numerical decisions: Reviewed and inapplicable. No number decides.
- Approximation: Reviewed and inapplicable. No place between two stops is made up.

`src/model/AutoMovieGeometryGarment.test.ts#garment solids read each shared closure and active face once through edits and undo` runs four sets of shut closures, among them none and two in the opposite order.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One stop is looked up in the given list. Several stops share one set, which a caller with many sites can hand over. Nothing is kept.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.readSite

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`readSite` gives the frame of a site on the moving cloth. `src/internal/garment-cut/readGarmentSite.ts` reads it from one face or from the rim of a mouth, whatever the garment is. Kinematics uses it in `garmentSites.ts`. A face without area or a mouth without length has no frame, and null says so.

`src/internal/garment-cut/cutGarment.test.ts#each site keeps to its place and axes on cloth that is turned, moved and bent` would fail if a frame slid or turned on its cloth. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. A face reads three points. A mouth reads its rim and the known third corners beside it.
- Shape construction: Reviewed and inapplicable. The cloth is read as it is.
- Spatial queries: Reviewed and inapplicable. The points of a site are numbered.
- Coupling: Reviewed and applied. One pass over the rim gives center, area and direction. A mouth that encloses less than the faces beside it cover is taken as shut, and its frame leads away from them.
- Numerical decisions: Reviewed and applied. Very large and very small coordinates are scaled before they are multiplied. A direction without length gives null. A face that is nearly flat to a line still gives a frame, whose normal is then uncertain and is not certified.
- Approximation: Reviewed and inapplicable. The frame is computed from the points.

`src/internal/garment-cut/cutGarment.test.ts#the mouth of a tube that lies pressed flat leads away from its cloth, on whichever side a layer lies` and `#the end of a sleeve points out of the arm hole, toward the start of its first run` check directions. `src/model/AutoMovieGeometryGarment.test.ts#garment sites keep finite frames and rim weights across scale and collapsed faces` runs from 1e-180 to 1e307 and counts one read per point.

Cases still due: a face that is folded to a line and opened again, compared with its first frame.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call reads its points once and keeps nothing. A rim of N points measures N chords. Solids on one site share the frame in `src/internal/garment-cut/prepareGarmentSolids.ts`.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.rimWeights

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`rimWeights` tells what share each point has in the center of a closed rim. `src/internal/garment-cut/rimWeights.ts` gives it half of the two chords beside it over the whole length. Kinematics binds a mouth to its points with it in `garmentSites.ts`. The rule holds for any closed line.

`src/internal/garment-cut/rimWeights.test.ts#computes chord-length barycentric weights summing to 1 around a closed rim` and `#a rim with no perimeter shares its weight equally` would fail if uneven points counted alike or a rim without length gave no share. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One share per point is computed, and an empty rim gives an empty list.
- Shape construction: Reviewed and inapplicable. The rim is not divided again.
- Spatial queries: Reviewed and inapplicable. The neighbours follow from the order.
- Coupling: Reviewed and applied. The length is summed once for all shares.
- Numerical decisions: Reviewed and applied. No sign is decided. Where twice the length would exceed the range, the points are scaled down once by a power of two, which leaves the shares unchanged.
- Approximation: Reviewed and inapplicable. The shares are those of the straight pieces themselves.

`src/model/AutoMovieGeometryGarment.test.ts#garment sites keep finite frames and rim weights across scale and collapsed faces` covers opposite greatest coordinates and expects two reads per point.

Cases still due: the weighted center compared with that of `readSite`, for a rim with a repeated point.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each chord is measured once and serves both of its ends, so N points take N chords instead of 2N. The scaled repeat measures them once more. Nothing is kept.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.namePart

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`namePart` gives the name of the part that draws a layer, or one form of a solid on it. `src/internal/garment-cut/nameGarmentPart.ts` is the one place where these names are made. The cut, the placed solids, `src/internal/skin-keys/dressModelSkins.ts`, Kinematics in `dressingRig.ts` and `garmentSolids.ts` and Human in `dressingScene.ts` use it, so they agree.

Two solids of one garment could get the same name, as the second form of `button` and the first of `button.1` do. `src/internal/garment-cut/cutGarment.ts` tells it and leaves the later solid out. A layer `a/button` and the solid `button` of a layer `a` could get the same name too. The id of a layer now stands in the name with its slashes escaped, so the first slash always ends the layer. A layer without a slash or a tilde keeps its name. The suites and an independent review are still due on the current source, for all three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Only the name is made.
- Shape construction: Reviewed and inapplicable. No surface is made.
- Spatial queries: Reviewed and inapplicable. The number of the form is given.
- Coupling: Reviewed and inapplicable. The name depends on its three inputs alone.
- Numerical decisions: Reviewed and inapplicable. The first form has the name without a number, stated or not.
- Approximation: Reviewed and inapplicable. A name is exact.

`src/model/AutoMovieGeometryGarment.test.ts#garment solids read each shared closure and active face once through edits and undo` compares the names of the placed parts.

Cases still due: a garment with `button` of two forms and `button.1`, in both orders, and layers with a slash and a tilde in their ids beside the solids whose names they had.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A name is one short text, and there is nothing to prepare or keep. N forms take N names, and a material takes that of the first form.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.placeSolids

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`placeSolids` puts the buttons, buckles and other solids of a garment on its cloth once. `src/internal/garment-cut/placeGarmentSolids.ts` prepares the solids with `prepareGarmentSolids.ts` and uses the result for one placing. A solid whose site is folded to nothing, or absent from the sewn cloth, has no place and is named in `omitted` with its site and the reason.

`src/internal/garment-cut/cutGarment.test.ts#a solid lies at its site with its own offset and turn, and follows the bent cloth` would fail if a solid lost its offset or stayed behind. The suites and an independent review are still due on the current source, for all three answers.

Human draws a dressing with it. `packages/human/src/internal/model/dressingScene.ts` calls it once for each worn layer, with the cut, the places of the fitted cloth and the ids of the shut closures. It uses all of the result: the parts and materials go into the model, the carriers hang each part on the skin, and each omitted solid becomes a warning, which `installHumanModel.ts` hands out with the scene. One placing is what this caller needs, because poses of the drawn person move the solids by their skin. No rule names a garment, a wearer or a kind of solid.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without solids or sites nothing is read. The shapes and masses of the cut are used as they are.
- Shape construction: Reviewed and applied. Each form keeps its geometry and gets a transform.
- Spatial queries: Reviewed and inapplicable. A site is found by its name, and of two alike the first counts.
- Coupling: Reviewed and applied. Shut closures are chosen before the frame is read. The frame of the cloth and the place of the form are composed once.
- Numerical decisions: Reviewed and inapplicable. No sign is decided here. Whether a site has a frame is decided by `readSite`.
- Approximation: Reviewed and inapplicable. The transforms are composed without a fit.

`src/model/AutoMovieGeometryGarment.test.ts#garment solids read each shared closure and active face once through edits and undo` expects nine read coordinates for 8 and for 16 solids on one face.

Cases still due: solids on a sound, a folded and an absent site, with the order of parts, carriers, materials and omitted solids compared.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call reads each site once, a folded one too, and makes the list of shut closures and the table of points at most once. S solids on one face so take nine coordinates instead of nine times S. Nothing is kept for the next call. Its only consumer places each cut once, so a kept table would save it nothing. The same case places the solids again with other closures and with the first ones, and expects the parts of a fresh list of positions each time.

Cases still due: the reads of the particles counted for one placing.

- satisfied: true

# src/model/AutoMovieGeometryGarment.ts#AutoMovieGeometryGarment.ringCenter

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/model/AutoMovieGeometryGarment.ts#ringCenter` gives the arithmetic mean of the declared vertices of a closed ring. The requested point is in the ring's frame. A translated rectangular section on a jointed support and an irregular limb section both supply XYZ vertices. The mean locates the transverse planes. It does not certify that the planes meet the surface. `src/internal/garment-wearer/ringSection.ts#ringSection` checks the projected polygon and rejects a centre on the boundary or outside the loop. Human's skin reader instead checks the closed intersection of the plane with the selected triangles.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each of the N declared points contributes once to three coordinates. No triangle, skin, mass table or rig is constructed. The section branch in `packages/compiler/src/internal/session/part-model/partWearerQueries.ts` returns before the binding and reduction queries.
- Shape construction: Reviewed and inapplicable to the mean. Input points keep their order. Closing the curve does not introduce a second copy of its first vertex.
- Spatial queries: Reviewed and inapplicable. The caller identifies the ring directly by name. It requires no search over faces.
- Coupling: Reviewed and applied. The three coordinates are independent. Each reduction traverses the supplied points directly, with one running sum and one correction. The work is linear in the number of points and needs no intermediate coordinate arrays.
- Numerical decisions: Reviewed and applied. For each addition the larger magnitude operand is subtracted first from the rounded sum, recovering the small addend's lost part. The residual is accumulated separately and combined before division. If the corrected total alone overflows, dividing both terms before adding keeps the mean representable. If an intermediate sum overflows, `src/internal/vectors/vector3/mean.ts#exactMean` recovers that component in units of the smallest binary64 subnormal and rounds the quotient once. This fallback is shared across overflowing coordinates. The ordinary reduction is compensated binary64 arithmetic with no claim of exact rounding.
- Approximation: Reviewed and inapplicable. Each sample has equal weight. The cross section keeps the original edge lengths and splits them only where they cross the planes.

In `src/model/AutoMovieGeometryGarment.test.ts#a translated irregular ring retains its small offsets and cancelling coordinates` the four X displacements from 2^48 sum to 1/4, giving a mean displacement of 1/16. Two opposite Z values cancel, leaving (1/64 - 1/8) / 4 = -7/256 in either order. The smaller positive term disappears in a plain sum. The rectangular section in `packages/compiler/src/internal/session/dressing/partWearer.test.ts` independently gives a quarter perimeter of 0.1875 m.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The reduction holds no state between rings. `packages/compiler/src/internal/session/part-model/partWearerQueries.ts` registers the centre and projected section together under the selected name and resolved points, line and front. A section skips carrier face evaluation, mesh preparation and pose. A change of height changes the key. Restoring the ring restores the same input. The registry belongs to the compiler session.

`packages/compiler/src/internal/session/dressing/dressingProvider.ts#readSection` keeps the measured result, including a failure, by name for one dressing product. Layers sharing its wearer reuse that section for figures, passages and the placement centre. An explicit cut subject resolves separately in the layer's scope. For a posed support the placement centre comes from the moved ring and is stored once in the placement centres. The rest draft stays separate. `packages/human/src/internal/model/installHumanModel.ts` takes the same mean for a named ring before cutting a skin. `packages/compiler/src/internal/session/dressing/partWearer.test.ts#two layers share a measured section through a ring edit and undo` distinguishes the two section keys from the six layer reads and checks both centres and chart placements.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineCentroid

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/outlineCentroid.ts` returns the area centroid of a closed ring through `src/internal/planar-area/planarCentroid.ts`. A ring whose area rounding could produce gives the mean of its corners, and an empty ring has no value. Kinematics reads the centre of a support outline with it in `packages/kinematics/src/internal/mass-movement/leanMass.ts`, and Geometry the middle of a cut ring in `src/internal/garment-wear/cutGarmentRing.ts`. Neither passes a rule of its own. The flatness limit comes from the reach and the perimeter of the ring. `src/internal/planar-outline/outlineCentroid.test.ts#returns the area centroid of a polygon, not the vertex mean` and `src/internal/planar-outline/outlineCentroid.test.ts#falls back to the vertex mean for a degenerate outline` state both branches.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One pass accumulates the shifted moments, the reach and the perimeter. The corner mean needs its second pass only for a flat ring. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects two coordinate reads per point on an ordinary ring of 32 and 64 points and at most four on a line.
- Shape construction: Inapplicable. The answer is one point.
- Spatial queries: Inapplicable. Every corner contributes to the area.
- Coupling: Applied. Area, moments and flatness share the frame of the first corner, so no second pass measures the ring again.
- Numerical decisions: Applied. `src/internal/planar-area/exactPlanarCentroid.ts` decides a flatness that the error bound leaves open and the scales whose products leave binary64. `src/internal/planar-area/planarCentroid.test.ts#stays on the fast path within tight error for ordinary rings and triggers exact fallback only at extreme or ambiguous scales` counts the fallbacks and compares with exact dyadic centroids. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#keeps the same centroid branch when a near-flat perimeter is split and reversed` compares adjacent heights at three scales.
- Approximation: Inapplicable. The shoelace formula is the generating law of a polygon.

The expected counts and centres agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One linear evaluation serves one request. `outlineCentroid.ts`, `planarCentroid.ts` and `exactPlanarCentroid.ts` read only their arguments and keep nothing, so a ring that is edited and restored gives its first answer again. `leanMass.ts` and `cutGarmentRing.ts` each ask once for a ring, so an index or a stored centre would save nothing.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.outlineHull

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/outlineHull.ts` encloses an opening profile with arc bulges in a ring of straight sides. An outward arc adds two corners from `src/internal/planar-outline/outwardArcCorner.ts` and an inward arc keeps its chord. The rule reads only the winding, the bulge and the ends of an edge. `src/internal/environment-runtime/sightCone.ts` encloses the opening of any portal with it. `src/internal/planar-outline/outlineHull.test.ts#pushes an outward bulge's chord out by its sagitta` and `src/internal/planar-outline/outlineHull.test.ts#adds nothing for an inward bulge, which stays inside the chord hull` state both directions.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A profile without a bulge returns a copy of its corners. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects zero coordinate reads for it at 32 and 64 points and a positive count once one edge bulges.
- Shape construction: Applied. Each outward arc adds two corners however far it turns. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#containment includes boundary contact but refuses an edge leaving through vertices of a concave host, even when every inner corner is contained` checks an independently derived arc point against the ring.
- Spatial queries: Inapplicable. Each edge is read once in order.
- Coupling: Applied. The winding of the ring is the only value that edges share.
- Numerical decisions: Applied. The winding uses an exact sign. `outwardArcCorner.ts` rounds the exact corner away from the chord and from both end tangents, tries the other direction when one overflows and refuses a corner that overflows in both. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#rounds translated diagonal arc corners beyond the normal and both end tangents` and `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#finds the finite oblique corner when one direction of compensation overflows` compare corners with exact expectations. `src/internal/planar-outline/outlineHull.test.ts#keeps representable 1e308 circle arcs finite, refuses overflowing outward arc corners, and preserves edit/undo parity` expects the refusal.
- Approximation: Applied. The rectangle on the chord contains the arc for a bulge of at most one. The hull can exceed the arc and never cuts it, which is the side on which `sightCone.ts` may err.

The focused cases passed for the independent arc point, the translated diagonal, one overflowing direction and the unrepresentable corner.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Each call returns a fresh ring, leaves the profile untouched and keeps nothing. `sightCone.ts` asks once for each portal of a cone and holds the ring in the cone. The parity case in `src/internal/planar-outline/outlineHull.test.ts` states an edited and restored profile.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.placeInRing

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/placeInRing.ts` tells a point inside, on or outside a closed ring of either winding by the even-odd rule. Film reads it in `packages/film/src/internal/early-reflections/holdsPlace.ts`, Physics in `packages/physics/src/internal/clearance/readGroundSpot.ts` and `packages/physics/src/internal/influence/inFluidOutline.ts`, and Kinematics in `packages/kinematics/src/internal/path-laying/chartFlat.ts`, `packages/kinematics/src/internal/path-laying/followHeights.ts` and `packages/kinematics/src/internal/staging-reading/placeOnSurface.ts`. Geometry reads it for ground, garments, lattices and glyphs. No caller has a rule of its own. The only allowance is the rounding of the coordinates that a caller states. `src/internal/planar-outline/placeInRing.test.ts#tells inside, outside and the ring itself in either winding` states the three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A point on the ring ends the search at that edge. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects at most four coordinate reads for a hit on the first side and two per point for an interior point of 32 and 64 points.
- Shape construction: Inapplicable. The query builds no ring.
- Spatial queries: Applied. `src/internal/planar-outline/classifyRayEdge.ts` rejects an edge outside the ray's interval before any orientation test. A single probe reads every edge once.
- Coupling: Applied. The edges contribute to the parity independently.
- Numerical decisions: Applied. `src/internal/planar-outline/planarSideOf.ts` and `src/internal/planar-outline/beyondPlanarPad.ts` decide the side and the pad exactly where a filter leaves them open. `src/internal/planar-outline/placeInRing.test.ts#is exact where the coordinates are, and takes the ring as wide as they may be off` and `src/internal/planar-outline/placeInRing.test.ts#counts a corner on the ray once` state the ties.
- Approximation: Inapplicable. The pad widens the ring by the stated rounding and fits nothing.

The expected counts and ties agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One probe reads each of the N corners once and stores nothing. A tree over the sides would first sort and store all N, which one probe cannot repay. Callers with many probes convert the ring once and reject by its extrema before they ask. `readGroundSpot.ts` holds the bounds of its rings, `src/internal/surface-ground/prepareGroundMembership.ts` those of every ground and hole, and `src/internal/population-formation/gridPlaces.ts` the extrema and the rounding of its outline. `followHeights.ts` converts its rings once and reads a height of the ground at every probe as well. `src/internal/planar-outline/polygonInside.ts`, which probes one ring with every contact of another, builds one interval tree instead of calling this function.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarRounding

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-area/planarRounding.ts` turns the largest coordinate magnitude of the points into the coordinate rounding that planar predicates allow. Human's `packages/human/src/internal/figure-rig/restingFace.ts` states it for the faces on which a figure rests and `packages/human/src/internal/garment-wearer/prepareGarmentSection.ts` for the loop of a section, and Geometry for reduced meshes, planar regions, area cuts and the triangles of a hollow's floor. The limit follows from the binary64 format and the reach, not from a caller. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#varies unrelated planar polygons, scales and degenerate rings across all public operations` states three scales and the empty list.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One pass reads the two coordinates of each point. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects two reads per point at 32 and 64 points.
- Shape construction: Inapplicable. The answer is one number.
- Spatial queries: Inapplicable. Every point can hold the maximum.
- Coupling: Applied. The bound follows from the maximum in closed form.
- Numerical decisions: Applied. A coordinate that went through nested sums and products of the reach is off by a few units of relative rounding for each step. The bound allows 32 of them. The predicates treat it as an interval around exact signs, so a larger true error can only come from a caller that states less than its own. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#keeps crossings, lengths and area weights across tiny and huge scales` states the value at the largest and the smallest binary64 magnitudes.
- Approximation: Inapplicable. No fit takes part.

The expected values agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The function keeps no state. Pair queries take the same bound from extrema they already hold through `src/internal/planar-outline/ringPairRounding.ts`, so they neither join the rings nor scan them again. `gridPlaces.ts` and `src/internal/planar-region/admitRegionRings.ts` read it once for all their probes.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.planarSide

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/planarSide.ts` tells a point left of, right of or on a directed line, within an optional coordinate rounding. Triangulation reads it in `src/internal/planar-region/isEar.ts` and `src/internal/planar-region/insideOrOnTriangle.ts`, ring admission in `src/internal/planar-region/planarRingFailure.ts` and convex joins in `src/internal/planar-triangulation/joinConvexPieces.ts`. The other planar predicates share its rule through `src/internal/planar-outline/planarSideOf.ts`. `src/internal/planar-outline/planarSide.test.ts#names the left side positive and the right side negative` states the convention.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The predicate reads six coordinates, as `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#rejects disjoint x intervals before reading heights` expects.
- Shape construction: Inapplicable. The answer is a sign.
- Spatial queries: Inapplicable. Three points have nothing to prune.
- Coupling: Applied. One determinant decides the answer.
- Numerical decisions: Applied. Without rounding the sign is exact. With rounding a filter decides first, and an exact integer grid decides what the filter leaves open. A call therefore evaluates the exact path at most once, and never when the filter decides, against once for every call without the filter. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#resolves a unit determinant and one-step changes to the contact pad across scales` and `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#includes equality at the side and segment bands and separates adjacent values` state independently derived signs at adjacent values.
- Approximation: Inapplicable. The rounding widens the line and fits nothing.

The expected signs agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A constant number of operations answers one request and the function holds no state. Two calls share no part of their determinant unless all three points repeat, so there is nothing to prepare.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.pointOnSegment

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/pointOnSegment.ts` tells whether a point lies on a closed segment within an optional rounding. Human reads it for the tape on a skin in `packages/human/src/internal/garment-wearer/findHumanSkinTape.ts` and for garment sections and their corners in `packages/human/src/internal/garment-wearer/prepareGarmentSection.ts` and `packages/human/src/internal/garment-wearer/sectionCorners.ts`, and Geometry for contacts in `src/internal/planar-outline/polygonInside.ts`. Each states only the rounding of its own coordinates. `src/internal/planar-outline/pointOnSegment.test.ts#accepts points on the closed segment and refuses its extension` states both ends and the extension.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A point beside the x interval is refused before any height is read. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#rejects disjoint x intervals before reading heights` expects three reads for it and six for a point on the segment.
- Shape construction: Inapplicable. The answer is a boolean.
- Spatial queries: Applied. The two coordinate intervals reject before the orientation test.
- Coupling: Applied. The interval tests and the side are independent conditions.
- Numerical decisions: Applied. `src/internal/planar-outline/beyondPlanarPad.ts` keeps the residual of a rounded gap, and the side is exact, so at most one exact sign is evaluated. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#includes equality at the side and segment bands and separates adjacent values` states a gap that subtraction rounds onto the limit.
- Approximation: Inapplicable. No fit takes part.

The expected answers and counts agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A constant number of operations answers one request and the function holds no state. `polygonInside.ts` asks it only for the sides that its tree returns.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/polygonBounds.ts` returns the least and greatest coordinates of a sequence of points, and infinite extrema for none. Glyph outlines read it in `src/internal/typography-layout/glyphNeighbours.ts` and pairs of rings in `src/internal/planar-outline/ringsMeet.ts`. It has no threshold. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#varies unrelated planar polygons, scales and degenerate rings across all public operations` states both answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One pass reads each coordinate once, as `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects at 32 and 64 points.
- Shape construction: Inapplicable. The answer is two points.
- Spatial queries: Inapplicable. Every point can hold an extremum.
- Coupling: Applied. The two coordinates are independent.
- Numerical decisions: Applied. Comparisons of binary64 values are exact and no rounding enters. The documentation promised that a coordinate which is not a number is skipped. The type admits none, and the promise is gone.
- Approximation: Inapplicable. The extrema are values of the input.

The empty ring and the coordinate counts at 32 and 64 points passed. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#keeps crossings, lengths and area weights across tiny and huge scales` passed with both signed zeros and retained the sign of the first one.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`polygonInside.ts` and `ringsMeet.ts` in `src/internal/planar-outline/` measure each ring once and use the extrema for both the rounding and the rejection. `glyphNeighbours.ts` measures each contour once for all its pairs. The function holds no state.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonInside

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/polygonInside.ts` tells whether one simple ring stays inside or on another. It tests the corners, the crossings and the middle of each contact interval, so an edge leaving through a notch is found. `src/internal/planar-outline/polygonInside.test.ts#refuses an edge that leaves through a notch although every vertex is inside` states that case.

`src/internal/environment-runtime/slabReleases.ts` assigns each liftable piece of a floor, ceiling or roof to the room face or roof plane that holds it. `environmentBuilding.ts` and `buildingRoofs.ts` beside it ask with different hosts, and a piece may lie flush with an edge in both. A face without holes answers through this operation. Its boolean difference remains for a face with holes and for a piece that passes the edge by less than a weld.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Empty rings, separated boxes and a single corner are answered without an index. `src/internal/planar-outline/polygonInside.test.ts#skips interval-tree builds on trivial/box-rejected inputs, prunes subquadratically on n=32,64 strips, and matches edit/undo parity` expects zero builds for them.
- Shape construction: Inapplicable. The answer is a boolean.
- Spatial queries: Applied. One interval tree over the host serves the ray probes and the edge tests. The same case bounds the visits below half of all pairs and the edge tests at eight per inner side, on strips of 32 and 64 sides.
- Coupling: Applied. The contacts of one inner side are ordered along its longer coordinate and only the gaps between neighbours are probed.
- Numerical decisions: Applied. The side, the pad and `src/internal/planar-outline/contactMidpoint.ts` are decided exactly where rounding could change them. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#retains finite arc corners and detects notch exits when the chord overflows` states a notch at the largest magnitudes.
- Approximation: Inapplicable. The rounding of both rings widens the contact and fits nothing.

The expected answers and bounds agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call builds at most one tree and every probe of that call reads it. Nothing survives the call, so an edited and restored host is read afresh. The case named above expects one build and the same answer after the undo.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonIsSimple

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/polygonIsSimple.ts` tells whether any two sides of a ring that are not neighbours meet. Human refuses a crossed garment section with it in `packages/human/src/internal/garment-wearer/prepareGarmentSection.ts`. The admission of planar regions asks the same search for the pair of sides, through `src/internal/planar-outline/findMeetingSides.ts`. `src/internal/planar-outline/polygonIsSimple.test.ts#accepts a simple polygon and refuses a bow tie` and `src/internal/planar-outline/polygonIsSimple.test.ts#refuses a vertex touching a non-adjacent edge` state crossing and contact.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The boolean ends at the first meeting and formats no message. `src/internal/planar-outline/findMeetingSides.test.ts#keeps the earliest input pair for diagnostics and stops at the first hit for booleans` compares both modes.
- Shape construction: Inapplicable. The answer is a boolean.
- Spatial queries: Applied. `findMeetingSides.ts` sweeps the sides in order of x and skips disjoint heights. `src/internal/planar-outline/findMeetingSides.test.ts#prunes disjoint and sparse-overlap edge sweeps subquadratically across N and 2N edges` bounds the pairs at two per side against all pairs, for 32 and 64 sides.
- Coupling: Applied. Each pair is decided alone.
- Numerical decisions: Applied. The meeting uses the pad of the ring's own rounding. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#resolves a unit determinant and one-step changes to the contact pad across scales` separates adjacent gaps at the pad.
- Approximation: Inapplicable. No fit takes part.

The expected answers and bounds agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One sweep serves one call and nothing survives it. The boolean and the diagnostic reader share `findMeetingSides.ts`, and no caller asks both for one ring.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonShortestEdge

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/polygonShortestEdge.ts` returns the shortest side of a closed ring with its closing side, and infinity for no corners. `src/internal/planar-outline/polygonShortestEdge.test.ts#measures every edge including the closing one` and `src/internal/planar-outline/polygonShortestEdge.test.ts#returns infinity for no vertices` state both.

`src/internal/surface-line/prepareGroundBend.ts` asks it for each bed of a graded ground. The shortest side bounds the step over which the change of the climb is read. It leaves out a corner stated twice in a row, since such a side has no length and the step would vanish. `src/internal/surface-line/prepareGroundLine.ts` passes that bend to the contact of a line with the ground, which `src/internal/frame-rule/meetFrameSurfaces.ts` reads.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Each corner is read once and a side of length zero ends the scan. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects two reads per point at 32 and 64 points and at most four for a repeated first corner.
- Shape construction: Inapplicable. The answer is one length.
- Spatial queries: Inapplicable. Every side can be the shortest.
- Coupling: Applied. The sides are independent.
- Numerical decisions: Applied. Squared lengths are compared inside the interval where they neither overflow nor lose digits, and one square root ends the scan. Other sides use the scaled length. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#keeps crossings, lengths and area weights across tiny and huge scales` expects the exact side at 1e-250, 1 and 1e250.
- Approximation: Inapplicable. The length of a side is its generating law.

The expected lengths and counts agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One scan answers one request and the function holds no state. Every side has to be read once, so a preparation could not save a read.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.polygonsOverlap

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/polygonsOverlap.ts` tells whether two simple rings share a point, through `src/internal/planar-outline/ringsMeet.ts`. `src/internal/planar-outline/polygonsOverlap.test.ts#detects crossing edges, touching edges and containment` and `src/internal/planar-outline/polygonsOverlap.test.ts#separates disjoint polygons` state the four relations. `src/internal/model-pattern/prepareAreaCut.ts` and `src/internal/typography-layout/glyphNeighbours.ts` read `ringsMeet.ts` for the crossing of the sides alone.

`src/internal/environment-runtime/slabReleases.ts` needs containment too, since a piece can lie wholly inside a face, a stairwell or an earlier piece. It passes over the faces that a piece does not meet and builds the shared area only with the stairwells and earlier pieces that it meets. Contact counts here and shares no area, so the area still decides a piece that only touches another.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Separated boxes need no sides and no containment test. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts` expects at most two reads per point for them at 32 and 64 points, and more for an overlapping pair.
- Shape construction: Inapplicable. The answer is a boolean.
- Spatial queries: Applied. The boxes reject first and `findMeetingSides.ts` sweeps the remaining sides under the bound of its own case.
- Coupling: Applied. Containment is tested only after no sides meet, where one corner decides it.
- Numerical decisions: Applied. One rounding of both rings serves the box, the sides and the containment. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#resolves a unit determinant and one-step changes to the contact pad across scales` separates adjacent gaps at the pad.
- Approximation: Inapplicable. No fit takes part.

The expected answers and counts agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call measures each ring once and reuses its extrema for every later step. Nothing survives the call, so a moved and restored ring is read afresh.

- satisfied: true

# src/architecture/AutoMovieGeometryPlanarGeometry.ts#AutoMovieGeometryPlanarGeometry.segmentsMeet

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`src/internal/planar-outline/segmentsMeet.ts` tells whether two closed segments cross, touch or stay apart, within an optional rounding. Affordance outlines read it in `src/internal/affordance-admission/validateOutline.ts`, landings of a stair in `src/internal/environment-runtime/landingOnFloor.ts`, planar regions in `src/internal/planar-region/joinTouchingRings.ts` and ground boxes in `src/internal/surface-ground/prepareGroundMembership.ts`. `src/internal/planar-outline/segmentsMeet.test.ts#tells a crossing from a touch and from segments apart, in any order` states the three answers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Segments apart in x are answered before any height is read. `src/architecture/AutoMovieGeometryPlanarGeometry.test.ts#rejects disjoint x intervals before reading heights` expects four reads for them and eight for a crossing.
- Shape construction: Inapplicable. The point of the meeting is not returned.
- Spatial queries: Applied. The box test precedes every orientation test.
- Coupling: Applied. The four signs of the ends decide touch and crossing together.
- Numerical decisions: Applied. An exact crossing stays a crossing under any rounding. Each of the four ends has one sign without rounding and one with it, so a call evaluates at most eight signs, and none for segments whose boxes are apart. `src/internal/planar-outline/segmentsMeet.test.ts#tells two that cross by less than the rounding` and `src/internal/planar-outline/segmentsMeet.test.ts#tells an end one place of binary64 beside the line from one on it` state the limits.
- Approximation: Inapplicable. No fit takes part.

The expected answers and counts agree with the source as read. The cases have not been run on it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A constant number of operations answers one request, and each end's sign is computed once. The function holds no state. Callers with many pairs prune them first, as `findMeetingSides.ts` does by its sweep.

- satisfied: true

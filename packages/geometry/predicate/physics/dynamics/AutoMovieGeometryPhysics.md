# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.prepareSubmergedVolume

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`packages/kinematics/src/internal/motion-measuring/prepareVolume.ts` binds each solid of a rig that a statement measures against a plane, reads `below` at every pose and joins its four partials with the motion of the frames. The caller owns the motion, and this function the static cut in `src/internal/submersion/prepareSubmergedVolume.ts`. A solid is its dimensions, points or triangles, so a ball, a crate, a drum, a hull and a closed mesh that is not convex pass through the same call. Terrain and open meshes enclose nothing and give `null`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No density, inertia, draw normal or texture coordinate is made. `arm` is measured only when read. The control `buildConvexHull` makes the drawing data of the same points.
- Shape construction: Reviewed and applied. A ball, a box, a cylinder and a capsule are kept as their dimensions. The former capsule was two 64-sided solids with 2,052 vertices read at each cut, and `src/internal/submersion/submergeRound.ts` reads none. A hull is taken as the oriented loops of its faces.
- Spatial queries: Reviewed and inapplicable. A cut reads every corner of a hull or a mesh, because each one's height decides its side. No search tree could skip one without knowing its height.
- Coupling: Reviewed and applied. The constants of each face depend on the solid alone and are formed once, at the first plane that cuts it. A plane then costs one height for each corner and one share for each face.
- Numerical decisions: Reviewed and applied. The only decision about a corner is the sign of its height, for which `below` answers.
- Approximation: Reviewed and applied. Every kind has a closed form, so there is no interval between an inner and an outer solid any more.

The control for a round solid is the general law. Its volume, the area of the section and the first moments were derived again by hand from the integral of the cut disks and from the divergence theorem, and agree with the source.

The written cases stand in `packages/kinematics/src/internal/motion-measuring/submergeSolid.test.ts` and read this function through the public root of Geometry. `#closed-form box matches independent triangulated box oracle across oblique, 2D, tiny-normal and grazing planes` cuts the same box by its closed form and as a mesh. `#a cylinder and a capsule are prepared without the direction of any side` would see a solid that is laid out in sides again. `#closed %i-sided prism defers face work until cut and skips face loops when above or fully submerged` counts the reads of corners and faces. None has run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

`prepareVolume.ts` prepares a solid once and keeps the reader for its later poses. The reader copies the corners, extracts a hull once, and forms the constants of the faces at most once, with storage for C corners and F faces that every later cut uses. A box makes its eight corners at the first gradient. An edited solid needs a new reader, which shares nothing with the old one, and a restored solid gives the same numbers again. Neither the mass nor the appearance of the solid is read, so a change of either builds nothing.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.ISubmergedVolume.below

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`packages/kinematics/src/internal/motion-measuring/prepareVolume.ts` supplies the height of the solid's origin over a plane and the plane's normal in the solid's frame. It needs the volume below and, for a column that raises or tilts the solid, how the volume changes with those four numbers. `below` knows neither water nor body, and it answers in the same form for every kind of solid.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without a gradient no edge of a section is visited, while a partial cut with one visits every cut face.
- Shape construction: Reviewed and applied. A ball is cut in a disk. A box takes the closed polynomial of its three projected extents. A wall of a cylinder is an integral of disks cut by a chord, and a half ball follows from its spherical area by Gauss and Bonnet. Flat faces give signed tetrahedra, which count a hollow side right.
- Spatial queries: Reviewed and applied. A dry solid ends after its heights, and a covered one returns its whole volume. A cut solid visits each face once.
- Coupling: Reviewed and applied. The section gives the area and the first moments in the same pass as the volume. They are the partials themselves, so no difference step is taken.
- Numerical decisions: Reviewed and applied. `planeHeight` keeps a rounded height only when it exceeds the bound of its three products and three sums, 16 epsilons of the greatest term. Otherwise the sign comes from integers, so no corner lies on the wrong side. A face in the plane counts by the mean of both sides.
- Approximation: Reviewed and applied. The cut disk uses its powers below half a radian, where the eleventh term is under the rounding of the sum. Where the depth hardly changes along a wall, three stations of Gauss and Legendre miss by less than 1e-13 of the sum. A plane below the middle asks for the part above, so a shallow cap is never the difference of two large volumes. A sum over F flat faces rounds by a few times F epsilons of the added sizes of its terms, under a billionth for a hundred thousand faces. All of this is far below the half percent that a size may miss.

The controls are independent forms of the same volumes, namely the integral over the depth and the capsule without a wall. They agree on paper. In `packages/kinematics/src/internal/motion-measuring/submergeSolid.test.ts`, `#a round solid that the plane does not cut has none or all of its volume` holds a tin and a pill to their whole volume and the pill to the cap that a leaning plane cuts off its round end. `#a capsule is cut as its cylinder and its two half balls` and `#a plane through the axis of a cylinder leaves half of it` hold the halves. No case there asks for the four partials or cuts the wall of a cylinder aslant against an independent volume. None has run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A cut overwrites every height and all four partials, so no earlier plane reaches a later answer and planes may come in any order. The buffers belong to one reader. The constants of the faces are formed at the first partial cut and read by every later one, and the whole volume is summed once. There is no state to invalidate, because its caller prepares an edited solid anew.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.projectedTriangleCover

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`packages/kinematics/src/internal/motion-measuring/commonArea.ts` calls it for a moving triangle that `prepareCover.ts` has projected into the plane of a fixed one. It returns their common area and, on request, how the area changes with each corner. Kinematics moves the corners and sums the pairs. Two triangles in a plane are all that enters, so nothing tells a palm on a table from a sole on a step.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Without an output array no edge is clipped for its change.
- Shape construction: Reviewed and applied. The common polygon has at most six corners and is built once. No outline is fitted.
- Spatial queries: Reviewed and inapplicable. Two triangles have nine pairs of an edge and a side, and all of them can matter.
- Coupling: Reviewed and applied. The weights of both ends of an edge are linear along it, so one surviving interval gives the partials of both. Six central differences would clip the pair twelve times more.
- Numerical decisions: Reviewed and applied. The sides and the ends of each interval are compared as integers on one grid, and only the finished partials are rounded. An edge that both triangles share counts half, the mean of its two one-sided changes.
- Approximation: Reviewed and inapplicable. The area is that of the polygon itself, and there is no difference step. Where a corner leaves binary64 the answer is `Infinity`, which `packages/kinematics/src/internal/motion-measuring/sourceCover.ts` reports as open because it admits only a finite share.

The control on paper is a unit right triangle that slides across a half plane, whose lost area is the length of the cut times the step. No case has run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The moving corners change with every pose, so only the fixed triangle could be kept, and its three sides cost less than a lookup. Each call reads both triangles afresh and overwrites all six partials. An edit and its undo therefore give what a first call gives.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.listGroundCorners

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`packages/physics/src/internal/clearance/buildGroundTree.ts` builds the clearance tree of a ground from these triangles. `src/internal/surface-gap/listSurfaceTriangles.ts` and `src/internal/surface-line/prepareGroundLine.ts` read the same calculation for gaps and lines. It admits flat, sampled and graded rules and names no place. What the rule does not cover, and rings that cross, go to the caller's listener.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Triangles, their greatest distance from the rule and the kind of solid are returned. No mass or draw normal is made. A ground of depth 0 ends at its face and builds no wall.
- Shape construction: Reviewed and applied. The face is drawn once, and a graded rule passes in its own triangles. A side that two triangles share gets no wall. An underside repeats the face instead of drawing it again.
- Spatial queries: Reviewed and applied. The R edges of the rim are sorted along X with a running greatest end, so each of the S open sides visits only edges that can reach it there. Comparing all pairs takes S times R visits.
- Coupling: Reviewed and applied. Face, rim and underside follow in this order without a solve.
- Numerical decisions: Reviewed and applied. A side lies on the rim within the weld distance of the greatest coordinate, which is far above the rounding of a coordinate. Missing area is compared with the rounding of the plan's own span, so moving the ground does not change the decision. The triangulation reports rings that cross or overlap before their areas are subtracted.
- Approximation: Reviewed and applied. In a cell of a sampled grid the rule is bilinear and the drawing two planes. They differ most in the middle of the shared diagonal, by a quarter of the difference between the sums of opposite corners. That bound is returned as `spread`, and a graded rule returns its own.

`src/internal/surface-gap/listGroundCorners.test.ts#reports the same missing ground area at translated origins` states the decision on moved grounds. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One call draws the ground once and indexes its rim once. `src/internal/surface-gap/listGroundCorners.test.ts#indexes the rim once including the sides of a hole at finite depth` states that count. In Physics `packages/physics/src/internal/clearance/prepareClearanceSelections.ts` builds the tree during its preparation, and later queries read the tree. The function reads only the rule, the boundary, the holes and the depth, and keeps none of them, so a change of one of these four asks for a new list and nothing else does.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeSegmentDistance

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function binds a shape and its pose and reads the signed distance of world segments, whose radius may change along them. A caller with many segments at one pose, such as the lines of a net beside a post, places the shape once and gets one number for each. `preparePhysicalShapeNearest` takes the pose with every segment and adds the point and the normal. Both read `src/internal/physical-shape/query/prepareShapeLocalQuery.ts`, so they agree. The pose is one instant, and clearance over time stays with Physics.

Every kind of shape is admitted, and a point is a segment of no length. `src/internal/physical-shape/query/prepareShapeLocalQuery.test.ts` reads a turned box, a turned capsule beside a tapered segment, and a hull. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. No surface point or normal is made for the caller. The reading shares every search with the full contact, so the two distances agree.
- Shape construction: Reviewed and applied. A ball and a capsule are an axis with a radius, and a box is its extents. Only a hull needs faces, and one hull serves the search, its probes and the last reading.
- Spatial queries: Reviewed and applied. A segment against a round shape is one closed form for two segments. Against a box it is two ends, six planes and at most twelve edges. Against a hull the support search ends after at most 2V + 1 steps for V corners.
- Coupling: Reviewed and applied. The gap of a widened segment is convex along it. `src/internal/physical-shape/query/lowestSegmentGap.ts` reads its least place in closed form over one feature and between tangents over several.
- Numerical decisions: Reviewed and applied. A place that does not exist is `null`, and each acceptance is a positive comparison. Two gaps closer than the rounding of their coordinates count as one, and the first end wins.
- Approximation: Reviewed and applied. The search ends when the tangents leave less than that rounding, or on a billionth of the segment. Over any stretch the gap changes by at most the stretch and the change of the radius on it, so the second end misses by a billionth of the segment and its rise.

`src/internal/physical-shape/query/lowestSegmentGap.test.ts#it is as small as that of a fine search, from a third of its readings` states the comparison with an independent search and its work. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Faces, planes, extents, support corners and the shape's own transform are copied at preparation, the last by `src/internal/physical-shape/frame/preparePhysicalShapeFrame.ts`. A pose adds one frame that all of its segments share. The search over the corners of a hull is prepared at the first segment and kept. An edit of the shape does not reach a prepared reader, and a new one follows both the edit and its undo.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeBounds

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function gives the box along the world axes around a placed shape. Archetypes measures features with it, Compiler the played openings, Human the bounds of a body at rest, Kinematics the clearance of openings, Physics the solids of a scene and Render the solids it inspects. All of them read the one implementation in `src/internal/physical-bounds/preparePhysicalShapeBounds.ts`, which knows only the shape and the pose. `outward` widens the box for a caller that rejects pairs by it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Six numbers are returned. No contact, mass or face is calculated for them.
- Shape construction: Reviewed and applied. A box projects three extents and a capsule its axis, instead of eight corners or a sampled surface. A hull reads its V corners and not its buried points when its faces are known.
- Spatial queries: Reviewed and applied. The box needs six extremes, so one scan of the V corners serves all of them. The bound of `outward` is rounded away from the shape by a directed sum.
- Coupling: Reviewed and applied. The fixed offset and turn of the shape join the corners at preparation, so a pose costs one matrix.
- Numerical decisions: Reviewed and applied. Coordinates from 1e150 on leave the packed path, whose products could overflow. A sphere uses two directed sums, which keep an offset smaller than the spacing of the parent's place.
- Approximation: Reviewed and applied. Without `outward` the box carries the rounding of the placement. With it, 1,024 epsilons of the greatest coordinate are added on each side. An own point of the shape is at most 5.2 times that coordinate from its origin. A turn passes ten half-epsilon roundings over terms of six times its length, and a composed matrix errs by at most twenty epsilons in an entry. With rounded unit quaternions and the sums, both forms stay under 300 epsilons, so the widened box encloses the shape. The rest costs 0.2 picometres at one metre.

`src/internal/physical-bounds/physicalShapeBounds.test.ts#encloses a local offset smaller than the parent translation tick in broad phase` states the lost offset. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is read once at preparation, with its transform, extents and corners, and each pose costs work in V alone. `src/internal/physical-bounds/physicalShapeBounds.test.ts#takes an independent vertex snapshot on preparation after an edit and undo` states that an edit does not reach a prepared reader. The matrix of a pose is written into one buffer of the reader and overwritten by the next. Mass and appearance are not read. `packages/physics/src/internal/inspection/measureScene.ts` prepares each shape once. The contact reader in Physics accepts bounds that its caller already has instead of preparing them again.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeBoundsLowest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function gives the lowest world Y of a placed shape. `packages/physics/src/internal/physical-geometry/readNativePhysicalGeometryMinimumY.ts` reads it for a collider. It answers for every kind of shape and knows nothing of a floor.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One coordinate is read, so a corner costs three products where the whole box needs nine.
- Shape construction: Reviewed and applied. The lowest place of a ball, a capsule or a box is a closed form of its size and the turn.
- Spatial queries: Reviewed and rejected. A hierarchy over the V corners of a hull would visit fewer of them from the second pose on. The Physics reader asks once for each preparation, and building a hierarchy costs more than the one scan it would save.
- Coupling: Reviewed and applied. The turn alone decides the corner, and the height of the parent is added last.
- Numerical decisions: Reviewed and applied. Only a value is returned, so a tie between corners needs no order. The limit of 1e150 is the one of the whole box.
- Approximation: Reviewed and applied. The height carries the rounding of the placement, under 300 epsilons of the greatest coordinate by the count in `src/internal/physical-bounds/preparePhysicalShapeBounds.ts`. It is a rounded value and not a strict lower bound.

`src/internal/physical-bounds/physicalShapeBounds.test.ts#keeps the analytically known minimum Y for each kind across the three readers` states a known height for each kind. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A reader binds its shape once, with extents, transform and extreme corners copied, and makes no object at a pose. An edited shape needs a new reader, and the old one keeps its answers. Nothing else is read, so a change of mass or appearance prepares nothing.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.combineMassProperties

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function joins rigid parts into one mass, centre and principal frame. Human's `humanSegmentProperties.ts` calls it for the parts of a segment. A part states only its mass properties, so a cart with its wheels is the same kind of input as a limb.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The four results describe one body and each is formed once.
- Shape construction: Reviewed and inapplicable. The parts arrive as numbers, and no volume is integrated again.
- Spatial queries: Reviewed and inapplicable. Every part counts.
- Coupling: Reviewed and applied. Mass, centre and tensor follow directly. The principal axes alone need a solve, by sweeps of Jacobi over three entries.
- Numerical decisions: Reviewed and applied. A sum of finite masses that exceeds binary64 raises a RangeError. The sweeps end when each entry is below one epsilon of its diagonal, so the scale of the moments does not matter.
- Approximation: Reviewed and applied. The ended sweeps leave an error of a few epsilons of the greatest moment. The sweeps converge quadratically and need a few. After 32 without an end `src/internal/physical-mass-properties/physicalPrincipalAxes.ts` refuses with `SolverRefusal`, where it used to return its last state as if it were the answer.

`src/internal/physical-mass-properties/combineMassProperties.test.ts#adds the parallel-axis contribution about the combined centre` states values worked out by hand. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A call reads its parts and keeps nothing. The moments arrive with the parts, so a changed mass needs no shape again. The tensor comes from the same `preparePhysicalInertiaTensor` that `AutoMovieGeometryPhysicalInertiaTensor.prepareCompute` exposes, prepared inside and used once. After an edit of a part the caller calls again, and an undo gives the first numbers back because no earlier call leaves anything behind.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.capsuleMass

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`capsuleMass` integrates a uniform capsule from its radius and half length. Human's `humanSegmentProperties.ts` uses it and supplies the density itself. The formula names no limb. A half length of 0 gives the ball.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The volume and the two different moments are returned for one kilogram.
- Shape construction: Reviewed and applied. Cylinder and half balls have closed forms, so no face is made. A sampled capsule would need hundreds of them and still miss the moments.
- Spatial queries: Reviewed and inapplicable. No place is searched.
- Coupling: Reviewed and applied. Both solids add about the common centre.
- Numerical decisions: Reviewed and applied. Each solid enters by its share of the volume, so moments that binary64 can hold are not refused at large or small sizes. A volume or a moment that vanishes or overflows raises a RangeError.
- Approximation: Reviewed and inapplicable. The sum is the integral itself, up to the rounding of a few products.

`src/internal/physical-mass-properties/capsuleMass.test.ts#a uniform capsule retains its axial and transverse moments at the sphere limit` states a long capsule and the ball. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Two numbers go in and nothing is kept. The moments are for one kilogram, so Human changes the mass of a segment without a new integration. A changed length needs a new call, which costs a few products and would gain nothing from a table.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.hullFacesMass

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`hullFacesMass` integrates a uniform solid from the faces of its hull. Human's `humanSegmentProperties.ts` passes the hull that a segment already carries. The integral in `src/internal/physical-mass-properties/solidHullMass.ts` works for any closed convex faces.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Volume, centre and moments come from one pass over the faces.
- Shape construction: Reviewed and applied. The function takes known faces and extracts none, where a point set would need a hull first. A loop of n corners gives n − 2 tetrahedra.
- Spatial queries: Reviewed and inapplicable. Each face contributes once.
- Coupling: Reviewed and applied. The second moments are summed about the mean corner and moved to the centre of mass afterwards. The axes need the same sweeps as a combined mass, with the same refusal.
- Numerical decisions: Reviewed and applied. Summing about the mean corner keeps the digits of a hull far from its origin. A volume of 0 or less raises an Error.
- Approximation: Reviewed and applied. The rule for one tetrahedron is exact for squares. The loops hold the points themselves, so no fitted face enters. A face can be uneven by the weld distance, 1e-12 of the greatest coordinate, which moves the volume by at most that height over the surface. Only a solid thinner than about a billionth of its coordinates could miss a thousandth by it.

The control on paper is a tetrahedron on three axes with legs a, whose volume is a³/6 and whose centre lies at a/4 on each. No unit case names this function yet.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The hull belongs to the caller and is read once, so no second extraction takes place. The moments are for one kilogram and stay valid when only the mass changes. Changed points need the hull of those points, which `AutoMovieGeometryPhysicalHull.IShapeFactory.shape` gives after an edit and after its undo. The function itself keeps nothing.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.prepareShapePairContact

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`readPhysicalContact.ts` and `measureScene.ts` in Physics need the signed gap of two placed solids, an oriented normal and both witnesses, and a prediction needs an inclusive answer before rounding. `src/internal/physical-pair-contact/prepareShapePairContact.ts` gives them for any two shapes. Two boxes of half width 0.5 at x = −2⁻⁵⁴ and 2 have a gap of 1 + 2⁻⁵⁴, which a prediction of 1 must not admit. The reader decides that from the original offsets and not from the rounded distance.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two shapes need two preparations and one shape against itself needs one. A probe gives the contact and its bounds from one ranked query, where separate readers of contact and cutoff need two. No mass is read.
- Shape construction: Reviewed and applied. A ball is a centre and a capsule an axis. A box is eight corners and a hull its own. No surface is sampled.
- Spatial queries: Reviewed and applied. The search ends at the supporting features of both solids, also where they overlap, and reads both witnesses from them.
- Coupling: Reviewed and applied. One direction determines the gap and both witnesses. Each shape stays in its own frame until the difference is formed, because a shared far translation would hide both offsets.
- Numerical decisions: Reviewed and applied. `readRoundPair.ts` and `prepareMixedContact.ts` bound the gap from below and above on the placed inputs. The least binary64 number not below the gap is compared with the prediction, which admits exactly the gaps at or below it. A query without a certified interval raises `SolverRefusal` before a bound can escape.
- Approximation: Reviewed and applied. The reported distance is the nearest binary64 value of the gap, and both directed bounds go to a caller that asks.

`src/internal/physical-pair-contact/prepareShapePairContact.test.ts` states separated, nested and exchanged boxes against independent support planes. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A reader binds both solids and one workspace once, and any number of poses use them. It copies the fields of both poses before it writes to the workspace, so an accessor that calls the reader again does no harm. The points of the answer are new records. A hull is read once at preparation, so an edit needs a new reader and its undo gives the first answers again. `readPhysicalContact.ts` takes a reader that its caller already prepared.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeNearest

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function gives the nearest surface point, the normal and the place on a segment together with the distance. `packages/physics/src/internal/physical-geometry/projectNativePhysicalGeometry.ts` projects a point on a collider with it. The same search answers for every kind of shape, and a point is a segment of no length.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The place on the segment is searched by distance, and point and normal are formed once at the end. The reader of a hull's surface point is not prepared before a caller asks for it.
- Shape construction: Reviewed and applied. One hull serves the search and the contact. Round shapes and boxes need no faces at all.
- Spatial queries: Reviewed and applied. The features tried are those of the scalar reading. The first end of the segment wins a tie, and faces keep the order of the hull.
- Coupling: Reviewed and applied. The normal follows from the nearest place. A segment with two radii needs the convex search along one parameter, and nothing else is solved.
- Numerical decisions: Reviewed and applied. Within the weld distance of the surface two near points give no direction, so the normal is that of the face or, on the axis of a round shape, a fixed one. Each of these is a valid outward normal there. A difference longer than the weld distance, 1e-12 of the coordinates, errs in direction by about a thousandth of a radian at most, inside the half degree that a rotation may miss.
- Approximation: Reviewed and applied. The place is found to a billionth of the segment, and the point is turned back into the world with the rounding of one placement, under 300 epsilons of the greatest coordinate.

`src/internal/physical-shape-reads/preparePhysicalShapeNearest.test.ts#places an unequal taper against each shape's analytic surface` states the law of each kind. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape, its transform and the radii are bound once, and no hull is built at a query. Pose and segment arrive together, so each query places the shape again. The Physics reader asks once for each preparation, so no frame is formed twice in production. A caller with many segments at one pose has `preparePhysicalShapeSegmentDistance`, which binds the pose. A new reader follows an edit and its undo.

- satisfied: true

# src/physics/dynamics/AutoMovieGeometryPhysics.ts#AutoMovieGeometryPhysics.preparePhysicalShapeSpan

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

This function gives the interval that a placed shape covers along a direction. `packages/film/src/internal/reader/prepareWallReleases.ts` reads the thickness of a wall piece with it. Inside Geometry `contactFitDepth.ts`, `modelCavity.ts`, `modelReader.ts` and `rolling-tread/solidsSpanAlongAxis.ts` read the same `src/internal/physical-shape-reads/preparePhysicalShapeSpan.ts` for fits, cavities, models and treads. It knows only the shape, the pose and the direction.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Two numbers are returned. Neither the corner nor its face is reported.
- Shape construction: Reviewed and applied. Round shapes and boxes answer from their sizes. A hull answers from its points alone, so its faces are never extracted.
- Spatial queries: Reviewed and corrected. The first reading used to scan the N points for the low end and then build a hierarchy for the high end, although Film reads each piece once. One scan now gives both ends of the first reading. Up to twelve points stay with scans. For more, a hierarchy of boxes prunes the later readings, and a branch is skipped only when its far corner, computed in the order of the points, lies below the best. The control scans all N points twice for each axis.
- Coupling: Reviewed and applied. The axis is turned into the frame of the shape once, instead of turning every point.
- Numerical decisions: Reviewed and applied. The first of equal points wins, so earlier probes cannot change the answer. The interval itself needs no predicate.
- Approximation: Reviewed and applied. The result carries the rounding of the turned axis and of three products, a few epsilons of the greatest coordinate. The definition asks for a unit direction, and Film turns a unit axis for it.

`src/physics/dynamics/AutoMovieGeometryPhysics.test.ts#prepared hull spans prune distant corners while following a moving axis` states the comparison with a full scan. It counts the reads of the caller's points, which the reader now copies, so it no longer counts the visits. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Points, sizes and transform are copied when the reader is prepared, and the hierarchy is built once from that copy, never for a reader that is asked once. The boxes and the points can therefore not differ after an edit. A new reader follows an edit and its undo. The order of probes changes the visits and never the interval.

- satisfied: true

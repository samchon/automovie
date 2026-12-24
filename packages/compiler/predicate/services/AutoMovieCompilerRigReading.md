# src/services/AutoMovieCompilerRigReading.ts#AutoMovieCompilerRigReading.install

## @evidence .agents/skills/engine-contracts/clauses.md#no-subject-knowledge

`install` records `readRig` and `readDrawn` in `src/internal/rig-reading/`, which tell declarations apart by their tag. All numbers come from the declaration, through products of the model query or the collision world and the anchors of an environment. A figure and its skin come with the whole rig that the package of the figure makes, and `readRig.ts` hands it on under the id of the declaration without reading a part of it. A dressing comes as its fitted layers. The joints decide links, axes and ranges. The parts decide masses, solids and materials, and those that give way become sheets or pressed materials. The lines with matter decide cords. The contacts decide sites, and the effectors decide ends. What the entity states for its rig is laid over them. An id is compared with other ids and has no other meaning: the test "other names of the parts change only the names" replaces the ids of a joint, a part and a site.

A contact states its surface, what it holds and the radius on which it rolls. A joint states what it follows. These come first. Where a model does not state them, three rules still read a kind instead:

- `siteSurface.ts` and `modelSites.ts` choose the sizes, the normal and the open turn of a contact by its kind.
- `modelTree.ts` puts a level link between a pedal and the crank that carries it.
- `modelWheels.ts` reads the wheels and the belts of a running gear.

Repair: state the surface, the level joint, the rolling radius and the followers in every declaration that relies on these rules. The three rules then go.

- satisfied: false

## @evidence .agents/skills/engine-contracts/clauses.md#named-method

Methods, with MuJoCo read at `da8449a12f`:

- Mass, centre and inertia of a link: the sum of `mjCBody::InertiaFromGeom` in `src/user/user_objects.cc` (`linkMass.ts`).
- Frames of the links: the tree of `mj_kinematics1` in `src/engine/engine_core_smooth.c` (`modelTree.ts`). `AutoMovieKinematicsTreeSweep.sweep` gives the rest of an end where a joint rests at another value than 0 (`placeEnds.ts`).
- Followers, belts and the level link: MuJoCo's joint equality with a linear polynomial, written as a sum with equal bounds (`modelCouplings.ts`, `modelWheels.ts`).
- Corners of a contact: the convex hull in the plane of `AutoMovieGeometryMath.prepareConvexHull2D` (`modelEnds.ts`).
- Distance of the drawn surface from the solids: the distance from a convex solid is a convex function, so its greatest value on a triangle stands at a corner (`modelDrawn.ts`). `AutoMovieGeometrySeparationOperations.separateCores` measures it, and the law of a cylinder does for that kind (`prepareOutside.ts`).
- Spring of an elastic beam: the Euler-Bernoulli deflection of a cantilever that thins evenly, `F L³ / (3 E I t/r)`, set equal to that of a stiff beam on a hinge. Its damping is `2 ζ √(k J)` of one oscillator (`modelSprings.ts`).
- Rolling of a sphere: the force `c · N` at the lever `r` is the moment `c r · N` (`modelMaterials.ts`).
- Drag of a sphere: the measured coefficient, carried from the stated area to the disc `π r²` (`modelFlow.ts`).
- Plane of a sheet: the least width of a polytope over its faces (`sheetForm.ts`). Its mesh is a structured grid between two sides of the outline with diagonals that change sides (`sheetMesh.ts`). A site on it lies at the barycentric coordinates of the nearest triangle (`carryingPoints.ts`).
- Cells of a sheet and pieces of a cord: half of the length `(B / w)^(1/3)` at which matter of the bending stiffness `B` and the weight `w` bends under it, the scale of the heavy elastica (`modelSheets.ts`, `modelCords.ts`).
- Rest of a cord: the line without a load, straight and in its whole length. Its links hold it at their own places, and the simulation of loose parts finds where it hangs (`modelCords.ts`).
- Miss of the pieces of a cord: the sagitta `p² κ / 8` of a piece `p` at the greatest curvature `κ` of a catenary. `sinh(u) / u ≥ 1 + u² / 6 + u⁴ / 120` bounds that curvature from above (`cordCurvature.ts`, `cordError.ts`). A stated deviation gives the longest piece by the same law (`cordPiece.ts`).
- Warp of a worn garment: the affine map from the flat triangle to the worn one (`garmentSheet.ts`).
- A cushion: the rows of its indentation test, taken over unchanged (`modelMaterials.ts`).

Constants:

- 85 degrees, `jointMotion.ts`. Three turns in a row lose a direction at 90 degrees of the middle one, and near it the two others move by `1 / cos` of the middle turn. The limit is a choice, at which that factor is 11.5. It holds for a body of any size, because it is an angle.
- 24 and 16 corners of a circle, `siteSurface.ts`. They are a choice, and miss the circle by `1 − cos(π / n)` of its radius, 0.9 % and 1.9 % at any size.
- 64 units of rounding, times the greatest of 1 m and the lengths compared, `modelEnds.ts` and `sheetMesh.ts`. It decides whether a corner lies in the plane of a contact, whether two corners of a sheet lie on one row, and whether a side of whole cells needs one more. It is an allowance for the rounding of a change of frame and no proven bound.
- `√½`, `sheetForm.ts`. A thread closer to the normal of a sheet than to its plane does not run in the sheet.
- 2 pieces between the holds of a cord, `modelCords.ts`. With fewer it could not hang.
- 1/32 of a cord as its least piece where its line states no `deviation`, `modelCords.ts`. It is a choice without a source, because a limp line has no length of its own. A warning tells what the pieces miss.
- One half of the bending length, `modelSheets.ts` and `modelCords.ts`. It is a choice that gives a fold two cells.
- 1e-9 of a length, `modelCords.ts`. It decides whether a cord is too short and whether its holds lie in one place. It is an allowance for rounding.

No step repeats, so no limit ends the work. What is missing comes back as a finding.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieCompilerRigReading.test.ts` asks a session for a declared lever, a box, a box on a turned hinge, two gears, a part with its own friction, a supplied rig, a figure with its skin and an environment. It compares masses with the law of a box, frames with the declared places and the ratio with the numbers of teeth. The box on the hinge with other ids for its joint, part and site gives the same rig under those ids. An edit of a colour makes no new rig, and an edit of a mass makes one.

The tests beside each file vary the division of a bar, a crane below a turned root, a plate on a crank, a strut, a lock with a table, a rod and a latch, wheels on a belt, a slope, a ground with a hole, a beam that bends, drawn surfaces around their solids, outlines of sheets, a cloth on a rod and by itself, a rope between a mast and a boom, a filled pad and a sewn tube on a post. Their expected values come from laws.

`loopedRig.test.ts` takes a machine of 17 links with four loops through the admission and the tree sweep that this service uses. Its reach, digging depth and cutting height are compared with the published ones, and the lengths of its cylinders with the published strokes.

A name that is not declared and a declaration that is no body give no rig, because nothing has a shape there. Every other fault comes as a finding beside the rig that could be made, with tests. A range beyond the measured one is cut off at the measured one. A follower on a rod moves freely, because no coupling of a rig states the rod. A coupling with a joint of no single coordinate is left out, because a coupling binds two coordinates. A line that is too short gets the distance of its holds as its length, because matter that does not stretch cannot span more than its length. A follower at the ratio 0 is no fault and stands at its offset.

Missing:

- The last run of these tests, on the tree of `c0cb6ea48c`, failed in one: `sheetMesh.test.ts` counted a side of whole cells as longer by the rounding of its turn. `sheetMesh.ts` now takes that rounding off. The repair has not been run.
- The tests of a figure and its skin, of sheets, cushions, cords and dressings, and of stated surfaces, rolling radii and followers have never been run.
- A stated deviation of a cord is kept for a limp line while the joints are at rest. Neither a stiff line nor another pose is bounded, and a warning tells the length of the pieces. Repair: bound the curvature of a stiff line, and of a cord over the ranges of the joints that move its holds.
- A garment counts as unstrained in the place in which it was fitted. That, plies, pressed folds, sewn overlays and shut closures are named in a warning and not carried. Repair: give a loose sheet a rest shape for each triangle and a begin, a thickness for each triangle and pairs of points that are fast to each other.

- satisfied: false

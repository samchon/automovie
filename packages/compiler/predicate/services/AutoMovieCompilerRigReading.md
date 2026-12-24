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
- Rest of a cord: a regular polygonal arc of its own length between its ends. Its half turn is the root of `sin φ / (n sin(φ / n)) = D / L` (`cordRest.ts`).
- Warp of a worn garment: the affine map from the flat triangle to the worn one (`garmentSheet.ts`).
- A cushion: the rows of its indentation test, taken over unchanged (`modelMaterials.ts`).

Constants:

- 85 degrees, `jointMotion.ts`. Three turns in a row lose a direction at 90 degrees of the middle one, and near it the two others move by `1 / cos` of the middle turn. The limit is a choice, at which that factor is 11.5. It holds for a body of any size, because it is an angle.
- 24 and 16 corners of a circle, `siteSurface.ts`. They are a choice, and miss the circle by `1 − cos(π / n)` of its radius, 0.9 % and 1.9 % at any size.
- 64 units of rounding, times the greatest of 1 m and the lengths compared, `modelEnds.ts` and `sheetMesh.ts`. It decides whether a corner lies in the plane of a contact, whether two corners of a sheet lie on one row, and whether a side of whole cells needs one more. It is an allowance for the rounding of a change of frame and no proven bound.
- `√½`, `sheetForm.ts`. A thread closer to the normal of a sheet than to its plane does not run in the sheet.
- 2 and 32 pieces of a cord, `modelCords.ts`. With fewer than two it could not hang. The upper limit is a choice, at which a piece is 3 % of a cord of any length.
- One half of the bending length, `modelSheets.ts` and `modelCords.ts`. It is a choice that gives a fold two cells.
- 1e-9 of a length, `cordRest.ts`. It decides whether a cord is tight and whether its ends lie in one place or one above the other. It is an allowance for rounding.

One step repeats, the bisection for the half turn of a cord. It halves the interval from 0 to `π` down to the spacing of the numbers, so it ends after at most 60 steps. What is missing comes back as a finding.

- satisfied: true

## @evidence .agents/skills/engine-contracts/clauses.md#promise-on-unrelated-rigs

`AutoMovieCompilerRigReading.test.ts` asks a session for a declared lever, a box, a box on a turned hinge, two gears, a part with its own friction, a supplied rig, a figure with its skin and an environment. It compares masses with the law of a box, frames with the declared places and the ratio with the numbers of teeth. The box on the hinge with other ids for its joint, part and site gives the same rig under those ids. An edit of a colour makes no new rig, and an edit of a mass makes one.

The tests beside each file vary the division of a bar, a crane below a turned root, a plate on a crank, a strut, a lock with a table, a rod and a latch, wheels on a belt, a slope, a ground with a hole, a beam that bends, drawn surfaces around their solids, outlines of sheets, a cloth on a rod and by itself, a rope between a mast and a boom, a filled pad and a sewn tube on a post. Their expected values come from laws.

`loopedRig.test.ts` takes a machine of 17 links with four loops through the admission and the tree sweep that this service uses. Its reach, digging depth and cutting height are compared with the published ones, and the lengths of its cylinders with the published strokes.

A name that is not declared, a declaration that is no body, a range beyond the measured one, a rod and a follower at the ratio 0 are refused with tests. The first two name nothing that has a rig. The third contradicts the joint, no coupling of a rig states the rod, and a follower at 0 has no motion.

Missing:

- The last run of these tests, on the tree of `c0cb6ea48c`, failed in one: `sheetMesh.test.ts` counted a side of whole cells as longer by the rounding of its turn. `sheetMesh.ts` now takes that rounding off. The repair has not been run.
- The tests of a figure and its skin, of sheets, cushions, cords and dressings, and of stated surfaces, rolling radii and followers have never been run.
- A stiff cord rests in the arc in which it hangs, although it is straight without a load, because a cord of a rig has one rest shape. `prepareLoose` in `@automovie/physics` refuses such a cord. Repair: give a loose cord a rest curvature of its own.
- A garment counts as unstrained in the place in which it was fitted. Plies, pressed folds, sewn overlays and shut closures are named in a warning and not carried. Repair: give a loose sheet a rest shape for each triangle, a thickness for each triangle and pairs of points that are fast to each other.

- satisfied: false

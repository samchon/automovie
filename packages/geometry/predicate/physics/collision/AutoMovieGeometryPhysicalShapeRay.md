# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepare` binds a collider and then a body pose, and gives the first contact of a bounded ray with its point and normal. That answers where a line of sight, a pointer or a beam lands on a placed solid and which way the surface faces there. The pose is one instant. What happens between two instants, such as the first touch of moving solids, stays with Physics.

It takes every kind of collider and any pose, and the caller names the reach. The entry follows from the planes and curves of the shape, so no threshold is chosen. The same span readers serve `src/internal/surface-line/prepareConvexLine.ts`, which needs both ends of a stretch instead of the first contact. `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts#prepare hits and misses sphere, box, capsule and hull across poses and scales` varies the kinds and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. One contact is returned. Only a hull without supplied faces needs an extraction, and no mass is read.
- Shape construction: Reviewed and applied. A box is six planes, a hull its faces and a capsule two balls with the side between them. A capsule that a scale made uneven is taken back to unit balls instead of being meshed.
- Spatial queries: Reviewed and corrected. Every turned or oblique ray used to compare all F planes of a polytope on integers. `spanPlanes.ts` now encloses each crossing by its binary64 value and error, and keeps for the integers only the planes that can still hold the last entry or the first exit. That is usually one of each. A ray that surely misses, or enters past the reach, needs no integer at all. For round shapes `missesBall.ts` rules out a line by the distance of the centre before any integer is formed.
- Coupling: Reviewed and applied. `prepareRayFrame.ts` takes the line through both inverse frames, so the collider is never placed at a rounded world centre. The parameter of the line is shared by every frame.
- Numerical decisions: Reviewed and applied. Binary64 only rules a surface out, by bounds that count each rounding and the error carried through the frames. What it leaves open is decided on one integer grid, together with the reach, and the first face wins an equality. A line along an axis through frames without a turn, whose subtractions are exact, keeps binary64 and turns to the integers when a comparison is closer than its error.
- Approximation: Reviewed and applied. An exact crossing is rounded once for the distance and once for each coordinate of the point, so a far start costs no digits. On the binary64 path the entry carries its stated error.

`src/internal/physical-shape/ray/preparePhysicalShapeCast.test.ts` states balls, turned boxes, capsules and hulls with contacts worked out from their equations. It has not run on these sources, and no case compares the filtered answer with a comparison of every plane on integers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The shape is read once at preparation and each pose once when it is bound. Planes, sizes and both transforms are copied, so an edit does not reach a prepared cast and a new one follows the edit and its undo. The integers of a transform are formed at the first ray that needs them and kept for the pose. Those of a ray are formed at most once, however many surfaces of the shape ask for them.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.ISurface.read

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`read` gives the outermost point of a body in a direction, such as the side of a hull or the roof of a car. `packages/human/src/internal/humanoid-surfaces/prepareHumanoidSurfaceRayExit.ts` asks it how far a ray travels before it leaves a solid. `figurePalms.ts` and `installHumanModel.ts` reach that reader when a human model is built. The function knows no bone and holds no threshold of that caller.

Each shape is a closed set. A true tangent and a start on the surface are answered. A surface behind the start is a miss, however near it lies. The caller keeps its allowances to itself and applies them where `read` misses or before it asks. The section on `prepareSurface` lists them.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and corrected. The production caller reads the distance alone. An exact read used to form a root and a normal for every ball and capsule the line met, and three more roots for the point. `spanSphere.ts`, `spanCapsule.ts` and `rayCrossing.ts` now form each of them on its first reading, for the winner only. The distance and the choice of the winner use none of them, so neither changes.
- Shape construction: Reviewed and applied. Prepared planes and quadratics give the intervals, and nothing is built during a read.
- Spatial queries: Reviewed and applied. Each of the N shapes gets one span, and a shape whose line surely misses it costs no integer. A second, exact span is asked only where two distances lie closer than their errors. A tree over the shapes would need a box around each in every direction asked, for the few shapes of one body.
- Coupling: Reviewed and applied. The outer point is the earliest entry of the reversed line, measured from the asked point. No difference of two distances to a remote place is formed.
- Numerical decisions: Reviewed and applied. Two entries within their errors are compared as exact roots. Equal ones keep the first shape in the order of the body. An entry behind the asked point is no answer, and one at the point itself is.
- Approximation: Reviewed and applied. Where the rounded distance would cancel the coordinates, the point is placed from the exact crossing.

`src/internal/physical-shape/ray/preparePhysicalShapeSurface.test.ts#reads every side of a body, the outermost shape first` states the winner on each side. `#keeps the point and the normal of its query after the caller moves the start` states that a late reading still answers for the query. Neither has run on these sources, and no case counts the roots that a reader of the distance saves.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A read uses the spans that `prepareSurface` made and builds nothing. It keeps neither the last winner nor its direction, so the order of reads changes no answer. The line of the winner is kept during one read, so a tie does not read the caller's point again. An answer holds its own copy of the start for a point that is read later, and keeps that point and its normal once they are formed.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareSurface

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareSurface` binds the shapes of one body and names those without a surface. It takes any shapes and knows no body. `packages/human/src/internal/humanoid-surfaces/prepareHumanoidSurfaceRayExit.ts` prepares one surface for each solid of a bone, because it admits a near miss of one solid before it compares it with the next.

These rays of that caller take the shared answer:

- A sphere and a capsule: every ray that leaves the solid at or after its start. For a capsule the caller still compares both of its cap allowances.
- A box and a hull with faces of its own: the same rays, where no face is nearly parallel to them. The caller sets that limit at a part in 10^12.

These answers stay with the caller, because they follow its allowances and not the surface:

- A line that passes a sphere or a cap so closely that the squared half chord is no less than -1e-9 m times the radius. It ends at the place nearest to the centre. A larger sphere would end elsewhere, so no second surface can stand in for it.
- A signed exit just behind the start, as for a station 5e-10 m outside a pole.
- A face nearly parallel to the ray, which the caller passes over while the station lies within 1e-9 m of it.
- A hull that stands for an affine capsule. `prepareSurface` reads its curved surface, and the caller wants the planes.
- Equal distances of two solids, where the caller keeps the first in its own order. Within one surface the first shape wins too.

None of them shows a fault of the shared law, whose surface is exact, so none was moved into it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Admission and preparation read the same sizes or planes, so no hull is built only to judge whether a shape encloses a volume.
- Shape construction: Reviewed and applied. The surface is a list of line readers. No shapes are merged into a mesh.
- Spatial queries: Reviewed and inapplicable. Every shape is bound once, and `read` answers for the search.
- Coupling: Reviewed and inapplicable. The shapes do not depend on each other.
- Numerical decisions: Reviewed and applied. A size of 0 or less, or a hull without faces, encloses no volume. A `RangeError` names such a shape, and any other error passes through. When all shapes fail, one error names each with its reason.
- Approximation: Reviewed and inapplicable. No fitted boundary replaces a shape.

`src/internal/physical-shape/ray/preparePhysicalShapeSurface.test.ts#reads the other shapes beside those without a surface, and names these` checks admission and the order of rejected shapes. In the same file `#keeps the point and the normal of its query after the caller moves the start` checks both coordinates after the caller changes the input vectors. Both passed locally.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One preparation builds at most one hull for each shape, and none where the shape carries its faces. All later reads use the copied planes, sizes and frames. An edited body needs a new surface, the old one keeps its answers, and a restored body gives the first ones again. Mass and appearance are not read.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.prepareCylinder

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`prepareCylinder` gives the first contact of a ray with a cylinder whose ends are flat, between two points. No kind of collider has this form, since a capsule is round at its ends, so a pole, a drum or a wheel would otherwise be met at a place where it has no surface. It is the static query of `prepare` for one more solid and answers in the same form.

Two points and a radius describe it, in any direction and at any size, and a solid without length is refused. `src/internal/physical-shape/ray/prepareCylinderSpan.ts` behind it also serves the cylinders of `src/internal/surface-line/prepareConvexLine.ts`. `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts#prepareCylinder hits barrel and flat caps across arbitrary cylinder axes and misses outside` varies the axis and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. The axis is normalized once, for the normal of an end. A cast forms the normal of the winning surface alone.
- Shape construction: Reviewed and applied. Two planes and one quadratic describe the cylinder, on its original end points. A rounded middle could move an end by more than a short ray travels.
- Spatial queries: Reviewed and corrected. Every ray used to be decided on integers. A ray that surely misses the ball around the cylinder now ends before any is formed, by about thirty products.
- Coupling: Reviewed and applied. Ends and side share the parameter of the ray. The later entry and the earlier exit give the interval.
- Numerical decisions: Reviewed and applied. The quadratic is multiplied by the squared length of the axis, so its signs and all comparisons with the ends and the reach are exact. An equal entry keeps the end.
- Approximation: Reviewed and applied. The axis vector is rounded only for the normal of an end. Root and speed keep 64 bits beyond the grid before the results are rounded to binary64.

`src/internal/physical-shape/ray/prepareCylinderCast.test.ts#tells a slanted ray on the top from one on the side and one past the rim` states the three cases. It has not run on these sources, and no case counts the integers of a miss.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

End points, axis, radius and the surrounding ball are copied or formed once, and any number of rays use them. An edit of the cylinder does not reach a prepared cast, and a new one follows the edit and its undo.

- satisfied: true

# src/physics/collision/AutoMovieGeometryPhysicalShapeRay.ts#AutoMovieGeometryPhysicalShapeRay.cast

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

`cast` follows a ray through a signed distance field to its first surface and gives the point, the normal and the caller's own sample there. `prepare` and `prepareCylinder` need planes or quadratics. A blend of solids, a rounded body or a sampled volume has none and states only how far a point is from it, and this function serves such a surface. The field stands still while the ray is followed, so it is a static query. Clearance over time stays with Physics.

The caller supplies the field, the reach and the tolerance in its own units, and whatever else a sample carries passes through unread. `src/physics/collision/AutoMovieGeometryPhysicalShapeRay.test.ts#cast sphere-traces an analytic SDF across scales, inside starts and misses` varies the size a thousandfold and has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Reviewed and applied. Each place costs one reading of the field. Only a hit asks for the six readings of its normal, and a miss asks for none.
- Shape construction: Reviewed and inapplicable. The caller supplies the field, and nothing is meshed.
- Spatial queries: Reviewed and applied. A signed distance is the radius of an empty ball, so each step may cross it whole (Hart 1996). Even steps no longer than the tolerance would read the field once for each.
- Coupling: Reviewed and applied. Each step depends on the reading before it. The normal is read after the search and does not change it.
- Numerical decisions: Reviewed and applied. Only a reading within the tolerance is a hit. A step too small to move the travel raises `SolverRefusal` with `stalled`, because a longer one could pass a surface.
- Approximation: Reviewed and applied. The point lies within the caller's tolerance of the surface. The normal is a central difference over the tolerance, or over the root of the rounding where that is longer. On a surface of radius R a difference over h turns the direction by an order of (h / R)², which is a ten-thousandth at a millimetre and ten centimetres. Across an edge it lies between the normals of both faces.

`src/internal/physical-shape/ray/castPhysicalShapeRay.test.ts#reaches a ball's surface in one exact step along its axis, with the outward normal` states the step and the normal. It has not run on these sources.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The field belongs to the caller, who prepares it once for all rays. A cast reads it afresh and keeps no answer, so an edit of the field reaches the next cast. The sample at the hit is returned as it was read, with no second reading at that place.

- satisfied: true

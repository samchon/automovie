# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepare

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepare](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts) takes one indexed or implicit triangle mesh and returns a fixed snapshot for strict static intersections. An empty mesh is accepted.

Unrelated callers hold such snapshots. Geometry's `src/internal/model-contacts/surveyed.ts` and `measureModelCrossings.ts` prepare the parts of any model. Physics' `src/internal/garment-wear/prepareGarmentGap.ts` prepares a body under cloth. Recovery's `src/internal/metaball-fitting/compareMetaballs.ts` prepares a recovered surface. Human prepares teeth and limbs. The snapshot holds triangles, boxes and ordinals and knows none of these subjects. Motion and contact forces stay with Physics.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. One hierarchy is built for a nonempty mesh and none for an empty one. The mean extent that orders candidates waits for the first ordered read, so a snapshot that only serves as a subject never sums it. No mesh or mass is built.
- Shape construction: Not applicable. Triangles are copied with their ordinals and never changed.
- Spatial queries: Applied. Every box is made of the smallest and largest stored coordinates and every parent is the union of its children. No rounding enters, so each box encloses its triangles exactly.
- Coupling: Reviewed. Boxes depend on the copied coordinates alone and nothing is solved.
- Numerical decisions: Reviewed. Only stored numbers are compared, so no exact predicate runs here. Malformed indices are refused before any triangle is read.
- Approximation: Not applicable. The triangles are the given surface.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prunes resident crossing trees without rereading subject bounds` reads each of two meshes of 64 and 128 triangles once, at 9n scalars each, and never again over three probes. Preparing for each of q probes would read 9qn scalars and exceed that count. The same case compares the reported pairs with an exhaustive loop. `src/internal/mesh-crossing/prepareMeshCrossingGeometry.test.ts#copies the index layout and encloses every triangle` checks ordinals and the root box and leaves an unused vertex outside.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

A snapshot owns its indices, triangles and hierarchy, so one build serves all later probes in either role. `measureModelCrossings.ts` formerly indexed a subject again although it held that subject's snapshot. It now passes the snapshot.

Editing the caller's arrays leaves the snapshot unchanged. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#uses prepared subject ordinals and invalidates only a refitted snapshot` moves the source mesh, still finds the old crossing through the snapshot, finds none through a refitted copy and finds the old one again afterwards. Colour and mass are not inputs. No cache lies outside the snapshot.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepareSelf

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[prepareSelf](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts) binds one mesh and returns a function that measures its own crossings, and its facing pairs within a margin, for any positions of the same topology.

Geometry compares a supplied pose against its own fixed topology. It reports strict intersections and requested facing gaps. It does not advance the pose or choose the next untangling step. Physics' `src/internal/garment-carry/prepareGarmentSettle.ts` uses the complete list, while Recovery's `src/internal/metaball-fitting/prepareMetaballSurface.ts` asks about existence with `stopAtFirst`. The [internal reader](../../../src/internal/mesh-crossing/prepareMeshSelfContact.ts) excludes neighbours sharing a physical vertex except for the same three distinct vertices listed twice. Such duplicated faces count as a coplanar crossing. `src/internal/mesh-crossing/prepareMeshSelfContact.test.ts#reports a face that is listed twice, whichever way round` covers that exception.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. Face normals are computed only for a positive margin. A `stopAtFirst` call ends at the first crossing. No posed mesh or mass is built.
- Shape construction: Not applicable. Physical vertices identify neighbours and leave the faces as given.
- Spatial queries. [refitRayHierarchyBoxes](../../../src/internal/mesh-ray-query/refitRayHierarchyBoxes.ts) recomputes the boxes affected by the pose. [visitMeshSelfPairs](../../../src/internal/mesh-crossing/visitMeshSelfPairs.ts) propagates changed faces up the tree when a prior complete list covers all other pairs. Two unchanged branches need no descent. In a mixed leaf each pair still needs at least one changed face. The other exclusions use widened boxes and bounds on opposing normals. The squared distance limit accounts for underflow. `src/internal/mesh-crossing/visitMeshSelfPairs.test.ts#bounds self traversal by the visited branches and pairs within separated leaves` covers the ordinary traversal.
- Coupling: Reviewed. Neighbours come from the bound mesh, and distances and normals from the current pose. Nothing is solved.
- Numerical decisions: Applied. The plane filter rejects a pair only while its extent lies between 2^-180 and 2^180 metres, where its volumes stay in range. Beyond it the exact signs decide, and [coplanarTrianglesOverlap](../../../src/internal/mesh-crossing/coplanarTrianglesOverlap.ts) scales the pair by a power of two. The facing test scales the edges of a tiny or huge face to about unit length, because only the sign of the product of two normals is read. For faces with largest edge components L and M that sign is exact wherever the product exceeds 2^-45 L²M². Nearer to a right angle either answer can come out, which the documentation of the operation states. For opposed faces [prepareMeshGapFilter](../../../src/internal/mesh-separation/prepareMeshGapFilter.ts) can reject a pair by a separating plane. [exactMeshGap](../../../src/internal/mesh-separation/exactMeshGap.ts) supplies the remaining squared gaps and the squared margin in the same integer units. Only an admitted pair needs the rounded square root.
- Approximation: Reviewed. The result covers static poses alone and bounds nothing between them.

The controls are in `src/internal/mesh-crossing/prepareMeshSelfContact.test.ts`:

- `#finds exactly the crossings that a test of all pairs finds on two tori` tests every pair without the hierarchy.
- `#agrees with the exact sign on faces just past a right angle at any size` compares faces tilted by 2^-40 either way with the product of their normals in integers, at 2^-300, 1 and 2^300 metres.
- `#keeps crossings and facing distances of a figure at both ends of the size range` expects one crossing and one facing distance, known by construction, on both sides of the plane filter's range.
- `#ends at one crossing of the full census and at none where the census is empty` compares `stopAtFirst` with the census of the same pose.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prepareSelf compares the facing gap before rounding its square or its length` separates two opposed sheets by one unit, then adds a lateral offset of 2^-27 units. Both distances round to one unit, but only the first pair belongs within that margin. The same reader measures units of 1, 2^-600 and 2^600 metres.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

One hierarchy, one neighbour table and one set of work arrays serve all poses of a topology. The boxes are refitted in place and the source ordinals stay.

[prepareMeshSelfContact](../../../src/internal/mesh-crossing/prepareMeshSelfContact.ts) keeps private copies of complete, nonstreamed lists with at most one witness per triangle on average. It compares all positions before reusing a list. A changed tolerance, margin, coordinate rounding or normal rescaling decision requires a fresh traversal. A failed outer read discards the old list. A nested read uses separate storage. Every retained witness comes from two unchanged triangles. Sorting the combined list by source pair preserves the public order, and separate records isolate later reads from caller edits. A first-hit request or a facing callback still observes the original traversal. Local edits can still require linear scans of coordinates, faces and nodes and a sort of the reported pairs. The incremental traversal has no new execution result.

The first pose is refitted as a whole, so a reader asked once copies and compares nothing. A caller that will ask again passes `retain`, and the first measurement then keeps its pose and its complete list, so the next one reads again only what moved. The answers are the same with and without it. From the second on the reader keeps the pose that its boxes hold in any case. Each later one is compared with it by `Object.is` through [placeMovedVertices](../../../src/internal/mesh-crossing/placeMovedVertices.ts), which finds every vertex that differs without a list from the caller. Only the leaves of these vertices and the boxes above them are computed again, and an equal pose computes none. `prepareGarmentSettle.ts` gains by this, because it measures one pose of a cloth up to five times and moves only the entangled neighbourhood between the turns. The whole surface is refitted when every vertex has moved, when the former pose failed while it was read, and when the mesh has more coordinates than the corners of its faces, where comparing would read more than it saves.

A call made from inside a callback of the same reader takes its own arrays, so it cannot disturb the outer one. Another topology or another map of physical vertices needs a new reader.

`src/internal/mesh-crossing/visitMeshSelfPairs.test.ts#bounds self traversal by the visited branches and pairs within separated leaves` counts one build and 9n coordinate reads for each pose, and compares a pose, its edit and its undo with new readers. In `src/internal/mesh-crossing/prepareMeshSelfContact.test.ts`, `#answers local edits, their undo and a pose edited in place as a new reader does`, `#recovers from a pose that fails while it is read` and `#keeps the outer pose while a callback measures another one` hold the kept pose to new readers, and `#reads the faces alone where most vertices belong to none` counts reads. `src/internal/mesh-ray-query/refitRayHierarchyBoxes.test.ts#reads the corners of the dirty leaves alone, however large the mesh is` allows 36 coordinates for one moved vertex among 64 and 128 faces, where a whole refit reads nine for each face. Human's seal and contour inspections accept the reader of an unchanged surface instead of building a second one.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The static [measure](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts) takes two indexed or implicit triangle meshes in one metre frame. It reports which triangles of the first strictly cross the second, with the ordinals of both. This is a static query on two surfaces, which Geometry owns. It says nothing about motion, depth or contact forces.

It serves a question about one pair, where neither mesh meets a third. The answer needs one hierarchy, for the second mesh, and the call builds that one and drops it. The caller chooses one witness for each triangle or all pairs, the tolerance at the borders of a face and a classifier of points.

The same rule reads unrelated surfaces. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts` gives it open floors, blades and coplanar sheets, and `src/internal/model-contacts/measureModelContacts.test.ts#agrees with both directed crossing lists at faces, edges and piercings` gives it closed boxes in both directions. Only exact signs, shared grid cells and ordinals enter, so no threshold belongs to a subject.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. A call builds one hierarchy, for the second mesh, and no mesh or mass.
- Shape construction: Not applicable. Both meshes stay as given.
- Spatial queries: Applied. Separated root boxes end the call without a triangle pair.
- Coupling: Reviewed. The call is `prepare(second).measure(first, options)`, so its order and refusals are those of the instance method.
- Numerical decisions: Applied. Exact orientation signs decide a piercing. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#distinguishes true crossings, coplanar overlap and shared edges or points` covers contacts, folds and overlaps of known answer.
- Approximation: Reviewed. The faces are the given surface.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#keeps every kind of contact at both ends of the size range` asks this form about nine contacts of known answer at five sizes from 2^-300 to 2^300. They include a blade that passes the plane by 2^-40 of the size and one that stops as far above it.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The hierarchy lives for one call. A second question about the same mesh belongs to `prepare`. Nothing is kept, so an edit or its undo is read afresh.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.measure

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

The instance [measure](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts) reports which triangles of a subject cross the prepared target, one witness for each triangle or all of them. The subject is a mesh or another snapshot.

Geometry's `src/internal/model-contacts/measureModelCrossings.ts` measures the parts of a model, both prepared. Physics' `src/internal/garment-wear/prepareGarmentGap.ts` measures cloth against a body with its own classifier of points. Human's `checkHumanTuskSpace.ts` measures teeth. Ties follow a grid step taken from the target's boxes and then the ordinals, so no caller sees the layout of the hierarchy.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The default stops at one witness for each triangle. No mesh or mass is built.
- Shape construction: Not applicable. Witnesses name source triangles.
- Spatial queries: Applied. Boxes are widened by the rounding of placed coordinates at the common reach. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prunes resident crossing trees without rereading subject bounds` allows 12n box tests for n = 64 and 128, where the exhaustive loop needs n² pairs and gives the same list.
- Coupling: Reviewed. Piercing and coplanar overlap are separate tests on the same pair, and piercing comes first.
- Numerical decisions: Applied. [spanMeshCrossingPlane](../../../src/internal/mesh-crossing/spanMeshCrossingPlane.ts) offers a rejecting plane only while the squares of the normal keep their precision. Otherwise the box and the exact signs decide. The coplanar test scales a tiny or huge pair by a power of two first.
- Approximation: Reviewed. The caller's interior tolerance and the coplanar limit are separate, and `#selects one or all pairs and recognizes a crossing immediately inside the authored tolerance` in the same file tests both sides of the tolerance.

Two cases in `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts` use pairs known by construction. `#keeps every kind of contact at both ends of the size range` puts nine contacts at sizes where the rejecting plane is offered and where it is not. `#gives the same answers to a prepared subject, a raw one and an existence question` places blades over floor tiles and expects one list from both kinds of subject, with and without a tolerance or a classifier.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The target is never built again. A prepared subject brings its triangles and root box, so separated parts return before any triangle is read. A raw subject is read once and never indexed. The ordering step is computed at the first ordered read and kept, which is safe because a snapshot never changes.

The call reads no cache of the caller. An edited target needs `withPositions` or `prepare`, and an edited raw subject is read afresh, so an undo repeats the first answer.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.crosses

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[crosses](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts) answers whether a subject crosses the prepared target at all.

Geometry's `src/internal/model-contacts/measureContactPair.ts` asks it for any two parts of a model. Recovery's `src/internal/metaball-fitting/compareMetaballs.ts` asks it for a fitted surface and Human's `branchClearance.ts` for branching limbs. Each reads the answer alone, so a list of witnesses would be wasted. A caller that must ignore some contacts supplies a classifier of points.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The search ends at the first accepted witness. No list, mesh or mass is built.
- Shape construction: Not applicable. No face is made.
- Spatial queries: Applied. Separated root boxes end the call. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prunes resident crossing trees without rereading subject bounds` allows three subject boxes, twelve target boxes and one pair for an early hit among 64 and 128 triangles.
- Coupling: Applied. Without a classifier the order of candidates cannot change the answer, so they are not sorted. With one they follow the order of `measure`.
- Numerical decisions: Applied. The decisions are those of `measure`, including both ends of the size range.
- Approximation: Reviewed. A negative answer states no distance between the surfaces.

The control is the list of `measure`, which must be empty exactly when the answer is no. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#gives the same answers to a prepared subject, a raw one and an existence question` compares them for touching and separated meshes. A classifier that accepts every point makes the search sorted, and its absence leaves it unsorted. `#keeps every kind of contact at both ends of the size range` in the same file asks for nine known contacts at five sizes.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

Both snapshots bring their own triangles and boxes, so a question about two prepared meshes reads no source coordinate. A raw subject is read once for the call. The ordering step is computed only when a classifier needs it.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#uses prepared subject ordinals and invalidates only a refitted snapshot` asks before an edit, after it and again through the old snapshot, and gets the first answer back.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.withPositions

## @evidence .agents/skills/contracts/clauses.md#ownership-and-demand

[withPositions](../../../src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts) takes new coordinates for the vertices of a prepared mesh and returns a second snapshot with the same faces. The old snapshot stays usable.

It serves a surface that is moved or edited without a change of its faces and is then asked against other meshes. `prepareSelf` answers a posed mesh against itself alone, and `prepare` would divide the faces again. A caller that holds both snapshots can compare two poses or undo an edit without work. The caller supplies the positions, so the motion that made them stays with Kinematics or Physics, and Geometry refits a static query.

The only condition is an equal count of coordinates. Every box follows from the new triangles, so no size, shape or distance of a movement is assumed. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts` moves rows of separate blades far aside and back, and lifts a single face off the one that it pierced.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#calculation-accuracy-and-efficiency

- Requested properties: Applied. The call reads n triangles and refits the boxes. It builds no mesh or mass.
- Shape construction: Not applicable. The index layout is shared with the old snapshot.
- Spatial queries: Applied. [replaceMeshCrossingPositions](../../../src/internal/mesh-crossing/replaceMeshCrossingPositions.ts) computes every leaf box from the new triangles and every parent from its children, so the boxes enclose the moved surface exactly however far it moved.
- Coupling: Reviewed. Triangles are found by ordinal, which the shared layout fixes. A different count of coordinates is refused.
- Numerical decisions: Reviewed. Only stored numbers are compared.
- Approximation: Not applicable. No estimate of the movement is made.

The control is a new `prepare` at the same positions. It reads the same n triangles and also sorts them to divide the hierarchy, which the refit never does. The refit therefore always does less work. After a strong deformation the old division can cost later probes more visits, and `prepare` then divides anew. The division affects only the order of visits, and reported pairs are ordered by grid and ordinal, so both give the same list. `src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#rebinds its prepared hierarchy to new positions without changing the original reads` checks a lifted copy and the unchanged original.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#reuse-and-preparation

The new snapshot shares the index layout and the division of the hierarchy and owns its triangles and boxes. The old one is never written, so readers that hold it are unaffected and an undo needs no work at all. The ordering step belongs to each snapshot and is computed again for the new positions when first needed.

`src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts#prunes resident crossing trees without rereading subject bounds` moves a subject away and back and expects the first answer each time.

- satisfied: true

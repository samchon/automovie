# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measure`, `prepare`, `prepareMeshCrossingGeometry`, `measureMeshCrossings`, `collectSpatialQueryCandidates`, `trianglesPierce`, `coplanarTrianglesOverlap`, `orient3d`, `orient2d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `measure` (src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts:87) is decided solely by the two meshes, options and exact geometric predicates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measure`, `prepare`, `prepareMeshCrossingGeometry`, `measureMeshCrossings`, `collectSpatialQueryCandidates`, `trianglesPierce`, `coplanarTrianglesOverlap`, `orient3d`, `orient2d`) was read in full. Method: median BVH candidate pruning (`buildMeshQueryHierarchy`) with exact adaptive-precision Shewchuk `orient3d`/`orient2d` transverse piercing (`trianglesPierce`) and scale-invariant `placedCoordinateRounding` coplanar overlap (`coplanarTrianglesOverlap`). Refuses malformed buffers or `interiorTolerance` outside `[0, 0.5)` (including `NaN`).

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts across transverse crossings, coplanar overlaps, shared edges/vertices, empty/implicit meshes, `allPairs`, `interiorTolerance`, malformed buffers and `NaN`/out-of-range refusals.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepare

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepare`, `prepareMeshCrossingGeometry`, `triangleIndicesOf`, `readMeshCrossingTriangles`, `buildMeshQueryHierarchy`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepare` (src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts:36) is decided solely by the target mesh buffers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepare`, `prepareMeshCrossingGeometry`, `triangleIndicesOf`, `readMeshCrossingTriangles`, `buildMeshQueryHierarchy`) was read in full. Method: defensive copy of triangle indices and positions plus median-split BVH construction (`buildMeshQueryHierarchy`) with mean-extent cell step; accepts empty surfaces and refuses malformed triangle buffers.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts across immutable snapshots under post-prepare buffer mutation, empty meshes and malformed index refusals.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prepareSelf

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`prepareSelf`, `prepareMeshSelfContact`, `buildRayHierarchy`, `refitRayHierarchyBoxes`, `visitMeshSelfPairs`, `resolveMeshPhysicalVertices`, `weldMeshVertices`, `trianglesPierce`, `coplanarTrianglesOverlap`, `triangleDistance2`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `prepareSelf` (src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts:68) is decided solely by the rest mesh, posed positions, options and stated geometric constants.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`prepareSelf`, `prepareMeshSelfContact`, `buildRayHierarchy`, `refitRayHierarchyBoxes`, `visitMeshSelfPairs`, `resolveMeshPhysicalVertices`, `weldMeshVertices`, `trianglesPierce`, `coplanarTrianglesOverlap`, `triangleDistance2`) was read in full. Method: SAH BVH built once and refit bottom-up per pose (FCL refit + `three-mesh-bvh` streaming `onFacing` callback), skipping physically adjacent triangles, applying Moller (1997) `40 * rounding * extent^2` separating-plane filter, exact Shewchuk piercing, coplanar overlap, and facing-pair `triangleDistance2 <= margin^2` (`roundingBound(8, margin^2)` box slack). Refuses wrong scalar count, `interiorTolerance` outside `[0, 0.5)` or non-finite/negative `margin`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts across piercing, facing pairs, `onFacing` streaming, `onPhysical` observer, and refusals on wrong vertex count, `NaN` tolerance and negative/`NaN` margin.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.crosses

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`crosses`, `measureMeshCrossings`, `collectSpatialQueryCandidates`, `trianglesPierce`, `coplanarTrianglesOverlap`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `crosses` (src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts:133) is decided solely by the target snapshot, subject mesh/snapshot and options.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`crosses`, `measureMeshCrossings`, `collectSpatialQueryCandidates`, `trianglesPierce`, `coplanarTrianglesOverlap`) was read in full. Method: early-exit (`stopAtFirst = true`) execution of `measureMeshCrossings` using exact Shewchuk `orient3d`/`orient2d` predicates and `placedCoordinateRounding` coplanar overlap, accepting either raw `IAutoMovieMesh` or a prepared snapshot. Refuses malformed buffers or `interiorTolerance` outside `[0, 0.5)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts across prepared and raw subjects, `acceptTransversePoint` filtering, refitted snapshots and malformed subject refusal.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.measure

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`measure`, `measureMeshCrossings`, `collectSpatialQueryCandidates`, `trianglesPierce`, `coplanarTrianglesOverlap`, `spanMeshCrossingPlane`, `placedCoordinateRounding`, `orient3d`, `orient2d`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `measure` (src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts:110) is decided solely by the prepared snapshot, subject mesh and options.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`measure`, `measureMeshCrossings`, `collectSpatialQueryCandidates`, `trianglesPierce`, `coplanarTrianglesOverlap`, `spanMeshCrossingPlane`, `placedCoordinateRounding`, `orient3d`, `orient2d`) was read in full. Method: deterministic BVH overlap census (`collectSpatialQueryCandidates`) with exact Shewchuk `orient3d`/`orient2d` transverse piercing (preferring transverse over coplanar when `allPairs` is false) and `placedCoordinateRounding` coplanar overlap. Refuses malformed buffers or `interiorTolerance` outside `[0, 0.5)`.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts across prepared snapshots, subject index admission, refitted independence and malformed subject refusal.

- satisfied: true

# src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts#AutoMovieGeometryMeshCrossingQuery.prototype.withPositions

## @evidence .agents/skills/contracts/clauses.md#no-subject-knowledge

The call closure (`withPositions`, `replaceMeshCrossingPositions`, `readMeshCrossingTriangles`, `refitMeshQueryHierarchy`) was read in full. Its names, constants, messages and branches carry no action, body, body part or kind of scene object. The result of `withPositions` (src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.ts:167) is decided solely by the original snapshot topology and replacement coordinates.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#named-method

The call closure (`withPositions`, `replaceMeshCrossingPositions`, `readMeshCrossingTriangles`, `refitMeshQueryHierarchy`) was read in full. Method: immutable bottom-up BVH refit (`refitMeshQueryHierarchy`) preserving triangle ordinals and leaving prior snapshots intact; refuses scalar counts differing from the original snapshot.

- satisfied: true

## @evidence .agents/skills/contracts/clauses.md#promise-on-unrelated-rigs

Verified through the public namespace in src/geometry/intersection/AutoMovieGeometryMeshCrossingQuery.test.ts confirming independent refit results, preservation of the original snapshot, and refusal on mismatched position cardinality.

- satisfied: true

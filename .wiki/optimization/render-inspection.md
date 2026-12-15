# Posed ray queries

Use [the mesh caster](../../packages/core/src/geometry/AutoMovieCoreGeometry.ts) for one resident mesh in its own coordinate frame. Use [prepareRayQuery](../../packages/render/src/scene/AutoMovieRenderInspection.ts) for repeated queries through a settled scene in world metres. Use `pick` for a point in a camera image.

## Mesh intersection

The [box query](../../packages/core/src/internal/mesh-ray-query/prepareBoxRay.ts) rounds the slab interval outward at both ends so a rounded exit cannot hide a corner on a closed ray segment. The triangle still checks the requested interval. The [intersection](../../packages/core/src/internal/mesh-ray-query/castRayHierarchy.ts) projects original corners along the dominant ray axis. Adjacent faces evaluate the products on a shared edge in opposite order. Reconstructing a corner from a rounded edge would lose this property. See [PBRT bounds](https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/core/geometry.h#L1401-L1427) and [triangle projection](https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/shapes/triangle.cpp#L198-L250).

The nearer child runs first. A pending child's entry distance can rule it out after a hit, even after refitting the tree. Overlapping boxes can still require every face. For a single pick, the [linear strategy](../../packages/core/src/internal/spatial-search/buildRayHierarchy.ts) copies corners into one leaf and skips centroid partitioning, following the single scan in [Three.js Mesh.raycast](https://github.com/mrdoob/three.js/blob/r187/src/objects/Mesh.js).

For repeated rays, [scene traversal](../../packages/render/src/internal/collision-inspection/prepareInspectionRayTraversal.ts) prepares a second hierarchy over posed mesh boxes. The camera's near-surface grid shares the hierarchy and side filters across samples. Equal distances retain scene order for the camera and path order for public queries. Previously, one culled triangle before a visible face caused two traversals in [drawnHit](../../packages/render/src/internal/camera-inspection/drawnHit.test.ts). The test requires one.

[The hierarchy](../../packages/core/src/internal/mesh-ray-query/castRayHierarchy.ts) keeps the original triangle number through median splitting and refitting. As in [pbrt-v3 13d871f, BVHAccel::Intersect and IntersectP](https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/accelerators/bvh.cpp#L662-L729), visibility can stop on the first admitted face and a closest hit shortens the remaining segment. Side filtering precedes both decisions. A rejected front layer cannot hide a drawn layer behind it.

`nearestDetailed` and `allHits` retain the two triangle coordinates from the intersection. The signed determinant gives the front side. An exhaustive read keeps the original segment throughout one traversal, then sorts by travel and original ordinal. It retains every coincident triangle. For H hits the collection needs O(H) storage and O(H log H) sorting. The visibility and nearest operations need only the traversal stack and a constant amount of hit state.

At the ray origin, opposite windings can yield `-0` and `+0`. [pbrt-v3 13d871f, GeometricPrimitive::Intersect](https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/core/primitive.cpp#L118-L121) updates the distance and primitive together. AutoMovie admits zero travel and resolves ties by original ordinal. `nearestDetailed` keeps the winning face's distance, including its sign, so it agrees with `allHits()[0]` without collecting other hits. The simpler `nearest` and `nearestHit` queries preserve the last admitted travel in traversal order.

## World snapshot

The camera supplies layer membership. The snapshot includes eligible geometry behind the eye and outside the frustum. Count complete triangles after draw ranges, visible groups and the optional opacity filter, before allocating triangle buffers. A budget failure returns no index. The successful reader owns the posed positions, source vertex indices, draw state, inspection paths and per-mesh indices. Release the reader to release those buffers. Rebuild it after changing the pose or materials.

[Three.js 7817146, Mesh.checkGeometryIntersection](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/objects/Mesh.js) reads the current vertices and selects material sides in mesh space. AutoMovie reads the same vertex API at preparation, including sparse morphs and dual quaternion skins. Its world-space winding changes under a mirror, so admission swaps the side while the returned normal retains the world winding. The compact triangle ordinal counts filtered group draws. Use the three source vertex indices for interpolation.

[WebGLRenderer.renderBufferDirect](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/WebGLRenderer.js#L1233-L1251) intersects the original draw interval with the group and buffer. A start of −3 and count of 6 leaves one triangle. Clamping the start before computing the end would charge and pick a second triangle.

A miss with skipped paths leaves coverage unknown. A shader material or an unrecognized compile hook can move the surface outside its CPU box, so the [snapshot](../../packages/render/src/internal/collision-inspection/snapshotInspectionSurfaces.ts) reports its path even when the ray misses that box. Engine shading patches that preserve positions and skin or morph patches with matching CPU readers remain eligible. Registration tracks the patch object because a user can reuse its program key. A hit on a masked triangle leaves texture coverage unknown. Use a raster pass when the question concerns visible pixels.

## Camera selection

The [frame picker](../../packages/render/src/internal/diagnostic-overlays/pickInspection.ts) clips to the near and far planes and filters posed boxes before indexing. It merges hits only within one mesh and compares each travel to the preceding retained travel. The final ordering uses view depth. The dominant bone combines both banks of weights, with the previous point projection resolving ambiguous scores.

## Verification

The [coincident winding case](../../packages/core/src/internal/mesh-ray-query/detailedMeshRay.test.ts) preserves both zero signs on a closed zero-length segment. The focused core runs at `5feb5c7244` and `73fb22505b` covered the mesh hierarchy, refits and public geometry API. At `b8aba7fb0b` the [unit job](https://github.com/samchon/automovie/actions/runs/49477447984/job/152312394761) passed all 1,841 render tests. The two core failures involved loft caps and jets.

The [picker oracle](../../packages/render/src/internal/diagnostic-overlays/pickSurfaceHits.test.ts) matched repeated exclusion under orthographic and perspective projection. It counted one traversal per admitted mesh and no vertex reads for a rejected rigid box. Those counts establish the work removed in [#5178](https://github.com/samchon/automovie/issues/5178). They do not measure frame time. See the [campaign results](render-api-campaign.md#verification) for the remaining CI checks.

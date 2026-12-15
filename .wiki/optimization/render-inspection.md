# Posed ray queries

Use [the mesh caster](../../packages/core/src/geometry/AutoMovieCoreGeometry.ts) for one resident mesh in its own coordinate frame. Use [prepareRayQuery](../../packages/render/src/scene/AutoMovieRenderInspection.ts) for repeated queries through a settled scene in world metres. Use `pick` for a point in a camera image.

## Mesh intersection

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

The [coincident winding case](../../packages/core/src/internal/mesh-ray-query/detailedMeshRay.test.ts) checks both zero signs on a closed zero-length segment. The new nearest-query assertions await batch verification.

The implementation addresses [#5176](https://github.com/samchon/automovie/issues/5176), [#5177](https://github.com/samchon/automovie/issues/5177) and [#5178](https://github.com/samchon/automovie/issues/5178). During batch verification, run the core mesh-ray-query and geometry suites, then render collision-inspection, diagnostic-overlays, inspection-identity and camera-inspection. Compare the exclusion oracle, mirrored Three intersections, repeated reads, skipped coverage, pose changes and four- and eight-slot bone selection. The preceding [CI run](https://github.com/samchon/automovie/actions/runs/49431912189) predates these changes. Runtime equivalence and cost remain unverified.

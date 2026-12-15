# Rendering API study

[Campaign #5175](https://github.com/samchon/automovie/issues/5175) covers the rendering sources at [70e51b568f](https://github.com/samchon/automovie/tree/70e51b568f31c13b69e4ae75f440114cbd8781cf). The local review at `434ef5186e` found only a workflow and a crafting document changed since that revision. A second pass through the exports, callers, tests and upstream implementation added no further accepted items. Recheck these paths if the baseline changes.

## Ownership

| Owner | Work in dependency order | Boundary |
| --- | --- | --- |
| A | [Detailed triangle hits](https://github.com/samchon/automovie/issues/5176), [posed world queries](https://github.com/samchon/automovie/issues/5177), [frame picks](https://github.com/samchon/automovie/issues/5178) | Geometry and inspection data, shared exports, core hierarchy, render inspection and picker |
| B | [Volume attenuation](https://github.com/samchon/automovie/issues/5179) and [shadow camera bounds](https://github.com/samchon/automovie/issues/5180) are independent. [Shader key identity](https://github.com/samchon/automovie/issues/5181) precedes [cutout coverage](https://github.com/samchon/automovie/issues/5182). | Existing material and light types, validation, staging, Three material and lighting adapters, film passes and a dedicated WebGL2 fixture |

Keep authored values in `interface`, deterministic geometric queries and validation in `core`, and runtime shader hooks and GPU resources in `render`. The installed Three.js 0.187.0 matches the release version in the local [Three source](https://github.com/mrdoob/three.js/tree/7817146e973c0c02deb8f854665f920e9d36a277). Reuse its physical materials, lighting, textures and shadow maps. The [material hooks](https://threejs.org/docs/pages/Material.html) used here depend on WebGLRenderer. A WebGPU implementation would need separate shader integration.

The [input contract](../../.agents/skills/development/convention.md#inputs) assigns numeric validity to the typed caller. Check the constraints specific to each operation, including ray travel order, shadow plane order, positive reference distance and RGB ranges. [Three.js Raycaster](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/core/Raycaster.js#L21-L23) and [MeshPhysicalMaterial](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/materials/MeshPhysicalMaterial.js#L325-L327) both use positive infinity as a default. Keep that distinction when checking unbounded travel and clear media.

## Choose the query by its answer

| Question | Existing entry | Decision |
| --- | --- | --- |
| Does a ray meet any triangle in a mesh? | [createMeshRayCaster](../../packages/core/src/geometry/AutoMovieCoreGeometry.ts) | Keep early exit for `blocked` and nearest-distance pruning. Collect all hits only on request. |
| Which posed faces intersect a world segment? | [snapshotInspectionSurfaces](../../packages/render/src/internal/collision-inspection/snapshotInspectionSurfaces.ts) | Expose a prepared snapshot for repeated rays. Own positions, side and identity for one pose. Rebuild after a change. |
| What lies under an image point? | [pickInspection](../../packages/render/src/internal/diagnostic-overlays/pickInspection.ts) | Preserve box filtering, face culling, per-mesh edge merging, dominant bone and view depth. Replace repeated exclusion with ordered hits. |
| Is a camera witness obstructed? | [Camera inspection #5106](https://github.com/samchon/automovie/issues/5106) | Keep its bounded policy and report unsupported cases. A skipped surface cannot certify a clear path. |

[Three Raycaster](https://threejs.org/docs/pages/Raycaster.html) delegates to each object's intersection method. AutoMovie also needs drawn ranges, inspection paths, mirrored sides, sparse morphs and a triangle budget. Use the existing CPU hierarchy to preserve the original triangle order and edge policy. [pbrt-v3](https://github.com/mmp/pbrt-v3/blob/13d871faae88233b327d04cda24022b8bb0093ee/src/accelerators/bvh.cpp) separates a visibility predicate from a detailed intersection. Keep that distinction when adding barycentric weights. Sorting every hit costs extra memory and work on overlapping geometry.

A hit on a cutout triangle describes the geometry. Its texel may be invisible. Only the raster pass in this campaign evaluates that coverage. No path tracing, new native dependency or WASM runtime is required.

## Apply authored values consistently

[buildRenderMaterial](../../packages/render/src/internal/material-textures/buildRenderMaterial.ts) already binds transmission, IOR, thickness and its green texture channel. Add linear RGB transmittance at a positive reference distance in metres. [KHR_materials_volume](https://github.com/KhronosGroup/glTF/blob/f6925ecaa292418b810369de31949e898e81a467/extensions/2.0/Khronos/KHR_materials_volume/README.md) supplies the units. [Three's transmission shader](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/shaders/ShaderChunk/transmission_pars_fragment.glsl.js) applies absorption. Keep the infinite-distance default inside the renderer. Test a zero channel at zero optical distance. Leave full extension import, dispersion and iridescence outside this change.

[Directional coverage #2504](https://github.com/samchon/automovie/issues/2504) closed during cleanup. [applyLightShadow](../../packages/render/src/internal/environment-lighting/applyLightShadow.ts) still leaves the orthographic width and height at ten metres. A larger map changes resolution within that footprint. Place the renderer's light and target together at the authored shadow anchor because [LightShadow](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/lights/LightShadow.js) reads both on every update. Preserve the directional source's orientation-only contract. Explicit bounds keep the pass count fixed and require the author to cover moving subjects.

[addRenderShaderPatch](../../packages/render/src/internal/material-textures/addRenderShaderPatch.ts) joins keys with a plus sign. A single key `a+b` collides with the pair `a`, `b`. Distinguish ordered source revisions while keeping uniform values outside program identity. Preserve the weak registry across disposal and independent clones.

[The film normal prepass](../../packages/render/src/internal/film-compositing/occludeFilmIndirectStage.ts) preserves vertex deformation but loses cutout coverage. [Three's normal shader](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/shaders/ShaderLib/meshnormal.glsl.js) lacks the alpha test. [WebGLShadowMap](https://github.com/mrdoob/three.js/blob/7817146e973c0c02deb8f854665f920e9d36a277/src/renderers/webgl/WebGLShadowMap.js) copies the cutoff and maps without authored opacity. Share the mask predicate across affected passes and preserve light-specific face selection. Keep ordinary meshes on the current fast path.

## Verification still required

The study used static inspection only. Each child gives its focused commands and fixtures. After implementation, compare ordered hits against repeated exclusion, verify camera and skinning results, and check the WebGL2 card at opacity 0.75 and cutoff 0.5. Texture alpha 0.6 must discard and 1 must survive. Exercise program reuse, failed draws, resource disposal and existing skin readback separately. Record the integrated commit and CI jobs before reporting runtime behavior or performance.

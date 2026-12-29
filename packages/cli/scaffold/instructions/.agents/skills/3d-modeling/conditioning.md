# Conditioning

Clean or reduce an asset only when a measured defect or cost warrants it.

## Frozen source

1. Save the original under [media records](../production/media-records.md) before any tool reads it, recording origin, terms and physical texture size.
2. Store converted, reduced or rigged derivatives with their settings, separate from the original.

## Import

<!-- @reference `AutoMovieIngestGltf` in `@automovie/exchange` and `AutoMovieRenderImportedModel` in `@automovie/render`. -->

1. Convert non-GLB formats such as [OpenUSD](#openusd) or FBX to GLB. Record the converter and any loss.
2. Inspect with `AutoMovieIngestGltf.inspect` from `@automovie/exchange` and settle findings.
3. Verify meters, right-handed axes, +Y up and +Z front. Apply only conversions the exporter missed, in one step. Place the origin at the base or, for hinged or mounted parts, the pivot.
4. Load with Three.js's glTF loader and wrap with `AutoMovieRenderImportedModel.create` from `@automovie/render`.
5. Register collision and measurement proxies and place contact sites on them. The engine infers neither from the mesh.
6. Drive moving parts (doors, wheels) by node path, [separating](parts.md#parts) fused parts first.

Before adopting a rigged body, check its skin follows a staged action. See [rigging](rigging.md) for new skins.

### OpenUSD

<!-- @reference [NVIDIA interchange guidance](https://docs.omniverse.nvidia.com/simready/latest/exchange-simready-assets.html), [OpenUSD units](https://openusd.org/release/api/group___usd_geom_linear_units__group.html) and [axes](https://openusd.org/release/api/group___usd_geom_up_axis__group.html), the SimReady coffee mug's material bindings, circlip pliers' physics layer and [CodePawl conversion losses](https://huggingface.co/datasets/codepawl/simready-glb). -->

1. Open the root layer in a USD tool. SimReady lists it in `.metadata/com.nvidia.simready.root_usds.json`.
2. Resolve references, payloads and textures for the selected variant.
3. Read the composed stage's `metersPerUnit`, `upAxis` and transforms.
4. Export visible parts to GLB without drawing collision helpers.

Compare GLB and stage under identical lighting. Check UVs, base color, normals, roughness and metalness against material bindings. Bake or rebuild required MDL shading lost in export.

Use physics layers and GLB extras only as references. Declare the action's joints and proxies in AutoMovie. For example, move both plier handles through their declared range and check the tips at both limits.

## Cleanup

<!-- @reference [matty/agent-skills](https://github.com/matty/agent-skills): local 3D intake distinguishes seam splits and unwanted shells. -->

| Repair | Where |
| --- | --- |
| Wrong shape or surface | A new generation request |
| Excess triangles, wrong format or fused parts | The [generation service](diffusion/models.md) if it remeshes, converts or segments |
| Duplicate vertices, tiny pieces or unused data | Script using [glTF Transform](https://gltf-transform.dev/functions) and [meshoptimizer](https://github.com/zeux/meshoptimizer) |
| Holes, inner surfaces or irregular triangles | A project-approved repair tool |

- Never weld texture-seam splits or intentionally separate sheets.
- Remove baked light and shadow where they conflict with scene lighting.
- After remeshing a textured asset, generate new UVs and bake from the frozen source.

## Reduction

- Before skin binding, reduce the triangle count while preserving seams and [detail](parts.md#level-of-detail) visible in the closest view.
- Reduce other costs only when [measurement](../visual-debugging/passes.md#drawing-cost) shows they limit rendering. For fewer joints or influences, follow [rigging](rigging.md#binding).
- Use flat cards only for distant views without depth or contact.

## Variation

| What varies | Do |
| --- | --- |
| An installed generator parameter (such as body build) | Use that generator |
| Whole or part size or placement | Transform it |
| Rigged body proportions | Change bone lengths under [rigging](rigging.md) |
| Smooth bulk or bend | Deform with a coarse lattice |
| A limited set of fixed variants | Find or generate each as its own source |
| Part count or one independent dimension | [Craft](crafting/SKILL.md) the form or [recover](crafting/lofting.md#recovery-from-a-mesh) it from the mesh |

## Final check

[Inspect](inspection.md) the derivative beside the frozen source in its scene, views and motion.

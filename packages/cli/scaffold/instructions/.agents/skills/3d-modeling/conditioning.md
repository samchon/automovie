# Conditioning

Clean or reduce an asset only when a measured defect or cost warrants it.

## Frozen source

1. Save the original under [media records](../production/media-records.md) before any tool reads it, recording origin, terms and physical texture size.
2. Keep every converted, reduced or rigged derivative apart from the original with the settings that produced it.

## Import

<!-- @reference `AutoMovieIngestGltf` in `@automovie/exchange` and `AutoMovieRenderImportedModel` in `@automovie/render`. -->

1. Convert non-GLB formats (such as FBX) to GLB, recording the converter and any loss.
2. Inspect with `AutoMovieIngestGltf.inspect` from `@automovie/exchange` and settle findings.
3. Convert in one step to meters, right-handed axes, +Y up and +Z front, placing the origin at the base (or pivot for hinged or mounted parts).
4. Load with Three.js's glTF loader and wrap with `AutoMovieRenderImportedModel.create` from `@automovie/render`.
5. Register collision and measurement proxies and place contact sites on them; the engine infers neither from the mesh.
6. Drive moving parts (doors, wheels) by node path, [separating](parts.md#parts) fused parts first.

Before adopting a rigged body, verify its skin follows a staged action; see [rigging](rigging.md) for binding a new skin.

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

- Reduce triangles for the closest view while keeping seams and visible [detail](parts.md#level-of-detail), before skin binding.
- Reduce other costs only when [measurement](../visual-debugging/passes.md#drawing-cost) shows they limit rendering; reduce joints and influences under [rigging](rigging.md#binding).
- Use flat cards only for distant views without depth or contact.

## Variation

| What varies | Do |
| --- | --- |
| An installed generator parameter (such as body build) | Use that generator |
| Whole or part size or placement | Transform it |
| Rigged body proportions | Change bone lengths under [rigging](rigging.md) |
| Smooth bulk or bend | Deform with a coarse lattice |
| A few fixed variants | Find or generate each as its own source |
| Part count or one independent dimension | [Craft](crafting/SKILL.md) the form or [recover](crafting/lofting.md#recovery-from-a-mesh) it from the mesh |

## Final check

[Inspect](inspection.md) the derivative beside the frozen source in its scene, views and motion.

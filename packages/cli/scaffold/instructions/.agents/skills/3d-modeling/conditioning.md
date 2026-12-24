# Conditioning

Clean or reduce an asset only when a measured defect or cost warrants it.

## Frozen source

1. Save the original under [media records](../production/media-records.md) before any tool reads it. They say where a restricted file goes and what to record about its origin and terms.
2. Record a texture's physical size too.
3. Keep each converted, reduced or rigged derivative apart from the original, with the settings that made it.

## Import

<!-- @reference `AutoMovieIngestGltf` in `@automovie/exchange`, `AutoMovieRenderImportedModel` in `@automovie/render` and `IAutoMovieExternalModelProvenance` in `@automovie/interface`. -->

1. Convert another format, such as FBX, to GLB. Record the converter and what was lost.
2. Read the file with `AutoMovieIngestGltf.inspect` from `@automovie/exchange`, and settle its findings.
3. Convert it in one step to meters and right-handed axes, with +Y up and the front toward +Z. Check a dimension you know. Put the origin at the base, or at the pivot of a hinged or mounted part.
4. Load it with the glTF loader of Three.js, and wrap the loaded object with `AutoMovieRenderImportedModel.create` from `@automovie/render`.
5. Register a collision proxy and a measurement proxy, and place the contact sites on them. The engine infers neither from the mesh.
6. Move a door or wheel by its node, named by its path in the file. Where it is fused, [separate](parts.md#parts) it first.

The ingest profiles cover static models and human rigs. Before you adopt another rigged body, prove that its skin follows a staged action. [Rigging](rigging.md) says how to bind a new skin.

## Cleanup

<!-- @reference [matty/agent-skills local 3D intake](https://github.com/matty/agent-skills/blob/41d0dac43697b27236e24f9ac735c1c4c34dab92/skills/local-3d-generation/SKILL.md#5-intake-in-blender) distinguishes seam splits and unwanted shells. -->

| Repair | Where |
| --- | --- |
| A wrong shape or surface | A new generation request |
| Too many triangles, a wrong format or fused parts | The [generation service](diffusion/models.md), if it remeshes, converts or segments |
| Duplicate vertices, tiny pieces or unused data | A script with [glTF Transform](https://gltf-transform.dev/functions) and [meshoptimizer](https://github.com/zeux/meshoptimizer) |
| Holes, inner surfaces or irregular triangles | A repair tool the project allows |

- Never weld a split at a texture seam, or sheets that are meant to be apart.
- Remove light and shadow baked into a texture where they fight the scene's light.
- After remeshing a textured asset, make new UVs and bake from the frozen source.

## Reduction

- Reduce triangles for the closest view, keeping the seams and the [detail](parts.md#level-of-detail) that view shows. Reduce before you bind a skin.
- Reduce any other cost only when a [measurement](../visual-debugging/passes.md#drawing-cost) shows that it limits the render. Reduce joints and influences under [rigging](rigging.md#binding).
- Use a flat card only in distant views without depth or contact.

## Variation

| What varies | Do |
| --- | --- |
| Something an installed generator takes as a parameter, such as a body's build | Use that generator |
| The size or place of the whole or of one part | Transform it |
| The proportions of a rigged body | Change the bone lengths under [rigging](rigging.md) |
| A smooth bulk or bend | Deform it with a coarse lattice |
| A few fixed variants | Find or generate each as its own source |
| The number of parts, or one dimension apart from the rest | [Craft](crafting/SKILL.md) the form, or [recover](crafting/lofting.md#recovery-from-a-mesh) it from the mesh |

## Final check

[Inspect](inspection.md) the derivative beside the frozen source, in the scene, views and motion it is used for.

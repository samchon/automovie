# Conditioning

## Frozen source

Keep the source and every derivative reproducible:

1. Freeze the file, sidecars and hashes locally before any tool reads them.
2. Record its origin, usage terms and their verification date beside it, and a texture's physical size.
3. Keep the original apart from converted, reduced or rigged derivatives. Record the source each derivative consumes.
4. Keep the editable source or the recipe and settings for each derivative.

A generated mesh's record also holds the model, version, seed, prompt, inputs by digest, settings and job identifier. It names the plan whose terms cover the output.

## What the use needs

Normalize each asset for its consumer. Clean or reduce it when a measured defect or cost warrants it. Add the work its use requires:

| Further work | For an asset that |
| --- | --- |
| [Modularization](modularization.md) | Moves as rigid parts on pivots |
| [Rigging](rigging.md) | Deforms |
| [Connections](modularization.md#frames-and-connections) | Carries crafted parts |
| [Variation](#variation) | Varies by a parameter |

Retopologize if the required deformation, subdivision or visible finish depends on it. After remeshing a textured asset, make new UVs and bake from the frozen source.

## Conditioning steps

### Normalization

Finish service-side remeshing or rigging in the service's required orientation, and check the returned orientation.

Convert units, axes and handedness in one named step. Verify a known dimension. Place the origin in the consumer's reference frame. Preserve the pivot and attachments on a hinged or mounted part.

### Cleanup

<!-- @reference [matty/agent-skills local 3D intake](https://github.com/matty/agent-skills/blob/41d0dac43697b27236e24f9ac735c1c4c34dab92/skills/local-3d-generation/SKILL.md#5-intake-in-blender) distinguishes seam splits and unwanted shells. -->

Choose a repair that preserves the accepted shape and the parts the consumer uses.

| Place | Removes |
| --- | --- |
| New generation request | A shape or surface error that needs a new source |
| Generation service, such as a [generator](diffusion/models.md) that remeshes, converts or segments | Excess triangles, wrong format or size, fused parts |
| Mesh script, such as [glTF Transform](https://gltf-transform.dev/functions) with [meshoptimizer](https://github.com/zeux/meshoptimizer) | Duplicate vertices, tiny pieces, excess triangles, unused data |
| A repair tool the project's tooling allows | Holes, inner surfaces and irregular triangles |

Distinguish splits at texture seams from open geometry. Identify intended separate sheets before welding nearby surfaces.

Correct a texture's baked light or shadow where it conflicts with the adopted lighting.

### Reduction

If mesh density limits the consumer, reduce it for the closest required view. Keep the [form tiers](crafting/construction.md#form-tiers) that view resolves. Preserve seams when merging vertices. Reduce before binding a new skin so weights bind to the final vertices.

Reduce any other cost only when [measurement](../visual-debugging/SKILL.md#rendering-cost) shows it limits the render:

| Measured cost | Remedy |
| --- | --- |
| Far or repeated triangles | Detail levels, instanced repeats, or a flat card where distant views need neither depth nor contact |
| Draw calls | Merge meshes by material; remove duplicate materials or maps |
| Texture memory | Lower resolution that stays clear in the closest view, small-texture atlas, GPU compression |
| Skinning | Fewer joints or influences per vertex, measured under [rigging](rigging.md#binding) |
| File size and load time | Quantized vertices and a compressed mesh |
| Triangles no view reaches | Their removal |

## Variation

What the parameter changes decides whether the mesh can stay:

| The parameter changes | Do |
| --- | --- |
| The size or placement of the whole or of one part | Transform that part |
| Rigged proportions | Change bone lengths under [rig choice](rigging.md#rig-choice) and let the skin follow |
| Smooth bulk or bend | Deform with a coarse lattice driven by the parameter |
| Count, structure or one independent dimension | Write a generating definition by [Crafting](crafting/SKILL.md), or by [mesh recovery](crafting/recovery.md) from the mesh |
| A property an installed generator takes as a parameter, such as a body's build or a chair's seat height | Use that generator |

A few fixed variants need no parameter: generate or fetch each as its own frozen source, accepting that their shared features will not match exactly.

Test a form that varies under [construction tests](crafting/construction.md#tests).

## Final check

Load the conditioned derivative through its consumer. Judge it under [form inspection](inspection.md) beside the frozen source, at the views and motion it is used for.

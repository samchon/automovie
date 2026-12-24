# Conditioning

Clean or reduce an asset only when a measured defect or cost warrants it, and add only the work its use requires: [modularization](modularization.md) for parts that move on pivots or carry crafted parts, [rigging](rigging.md) for a form that deforms and [variation](#variation) for one that varies.

## Frozen source

1. Freeze the file, sidecars and hashes locally before any tool reads them.
2. Record its origin, usage terms, the date they were checked and a texture's physical size beside it. For a generated mesh, add the model, version, seed, prompt, inputs by digest, settings, job identifier and the plan whose terms cover the output.
3. Keep the original apart from converted, reduced or rigged derivatives, and keep the source and the settings of each derivative.

## Conditioning steps

### Normalization

Finish service-side remeshing or rigging in the service's required orientation, and check the returned one. Then convert units, axes and handedness in one named step and verify a known dimension. Place the origin in the consumer's reference frame, preserving the pivot and attachments of a hinged or mounted part.

### Cleanup

<!-- @reference [matty/agent-skills local 3D intake](https://github.com/matty/agent-skills/blob/41d0dac43697b27236e24f9ac735c1c4c34dab92/skills/local-3d-generation/SKILL.md#5-intake-in-blender) distinguishes seam splits and unwanted shells. -->

Choose the place of a repair by what it removes, and preserve the accepted shape and the parts the consumer uses.

| Place | Removes |
| --- | --- |
| New generation request | A shape or surface error that needs a new source |
| Generation service, such as a [generator](diffusion/models.md) that remeshes, converts or segments | Excess triangles, wrong format or size, fused parts |
| Mesh script, such as [glTF Transform](https://gltf-transform.dev/functions) with [meshoptimizer](https://github.com/zeux/meshoptimizer) | Duplicate vertices, tiny pieces, excess triangles, unused data |
| A repair tool the project's tooling allows | Holes, inner surfaces and irregular triangles |

Distinguish splits at texture seams from open geometry, and intended separate sheets from surfaces to weld. Correct a texture's baked light or shadow where it conflicts with the adopted lighting.

Retopologize only if the required deformation, subdivision or visible finish depends on it. After remeshing a textured asset, make new UVs and bake from the frozen source.

### Reduction

If mesh density limits the consumer, reduce it for the closest required view, keeping the [form tiers](crafting/construction.md#form-tiers) that view resolves and the seams. Reduce before binding a new skin.

Reduce any other cost only when [measurement](../visual-debugging/SKILL.md#rendering-cost) shows it limits the render. Give a flat card only to distant views that need neither depth nor contact, and measure fewer joints or influences under [rigging](rigging.md#binding).

## Variation

What the parameter changes decides whether the mesh can stay:

| The parameter changes | Do |
| --- | --- |
| The size or placement of the whole or of one part | Transform that part |
| Rigged proportions | Change bone lengths under [rig choice](rigging.md#rig-choice) and let the skin follow |
| Smooth bulk or bend | Deform with a coarse lattice driven by the parameter |
| Count, structure or one independent dimension | Write a generating definition by [Crafting](crafting/SKILL.md), or by [mesh recovery](crafting/recovery.md) from the mesh |
| A property an installed generator takes as a parameter, such as a body's build or a chair's seat height | Use that generator |

A few fixed variants need no parameter: generate or fetch each as its own frozen source, accepting that their shared features will not match exactly. Test a form that varies under [construction tests](crafting/construction.md#tests).

## Final check

Load the derivative through its consumer and judge it under [form inspection](inspection.md) beside the frozen source, at the views and motion it is used for.

# Conditioning

## Frozen source

Keep the source and every derivative reproducible, in this order:

1. Freeze the file, sidecars and hashes before any tool reads them.
2. Record its origin, usage terms and their verification date beside it.
   - Record a texture's physical size from its source to set its scale.
3. Keep the original apart from converted, reduced or rigged derivatives.
   - Record the source each derivative consumes.
4. Make derivatives with saved scripts and settings.
   - Never edit them by hand in an interactive tool.

A generated mesh's record also holds the model, version, seed, prompt, inputs by digest, settings and job identifier. It names the plan whose terms cover the output.

Keep the frozen bytes locally, since service links can expire.

## What the use needs

Every asset is normalized, cleaned and reduced. Its use adds:

| Further work | For an asset that |
| --- | --- |
| [Modularization](modularization.md) | Moves as rigid parts on pivots |
| [Rigging](rigging.md) | Deforms |
| [Connections](modularization.md#frames-and-connections) | Carries crafted parts |
| [Variation](#variation) | Varies by a parameter |

Add quad topology, new UVs and rebaked maps for subdivision, editing, close views or user requests. After remeshing a textured asset, make new UVs and bake from the frozen source.

## Steps for every asset

### Normalization

Finish service-side remeshing or rigging in the service's required orientation, and check the returned orientation.

Convert units, axes and handedness in one named step, and check a known dimension. Put the origin below the asset's center at ground level.

### Cleanup

Remove a defect at the first of these places that can remove it, listed from least work to most:

| Place | Removes |
| --- | --- |
| New generation request | What the diffusion request page asks for |
| Generation service | Excess triangles, wrong format or size, fused parts |
| Mesh script | Duplicate vertices, tiny pieces, excess triangles, unused data |
| A repair tool | Holes, inner surfaces and irregular triangles |

Use a [generator](diffusion/models.md) that remeshes, converts or segments. Scripted cleanup can use [glTF Transform](https://gltf-transform.dev/functions) with [meshoptimizer](https://github.com/zeux/meshoptimizer). Repair tools include [PyMeshLab](https://github.com/cnr-isti-vclab/PyMeshLab) and [Blender's CLI](https://docs.blender.org/manual/en/latest/advanced/command_line/index.html).

Correct a texture's baked light and shadow only where it shows wrong in the render.

### Reduction

Reduce the mesh for its closest required view, keeping the [form tiers](crafting/construction.md#form-tiers) that view resolves. Merge duplicate vertices without losing texture seams. Reduce before rigging so weights bind to the final vertices.

Reduce any other cost only when [measurement](../visual-debugging/rendering-cost.md) shows it limits the render:

| Measured cost | Remedy |
| --- | --- |
| Far or repeated triangles | Detail levels, distant cards, instanced repeats |
| Draw calls | Merge meshes by material; remove duplicate materials or maps |
| Texture memory | Lower resolution, small-texture atlas, GPU compression |
| Skinning | Fewer joints or influences per vertex |
| File size and load time | Quantized vertices and a compressed mesh |
| Triangles no view reaches | Their removal |

Use a flat card for the farthest copies, and draw repetitions with one instanced mesh. Lower each texture only to the resolution its closest view resolves. Fewer joints or influences make a derivative that [Rigging](rigging.md#binding) measures.

## Variation

What the parameter changes decides whether the mesh can stay:

| The parameter changes | Do |
| --- | --- |
| The size or placement of the whole or of one part | Transform that part |
| Rigged proportions | Change bone lengths and let the skin follow |
| Smooth bulk or bend | Deform with a coarse lattice driven by the parameter |
| Count, structure or one independent dimension | A generating definition |
| A person's build | Use the parametric figure the installed packages provide |

Hand a change of bone lengths to the motion owner, which retargets. The generating definition comes from [Crafting](crafting/SKILL.md), or from [mesh recovery](crafting/recovery.md) with the mesh as its source.

A few fixed variants need no parameter: generate or fetch each as its own frozen source, accepting that their shared features will not match exactly.

Test a form that varies through bands at their ends, as [construction tests](crafting/construction.md#tests) set.

## Final check

Load the conditioned derivative through its consumer. Judge it under [form inspection](inspection.md) beside the frozen source, at the views and motion it is used for.

# Shape hints

Start with the existing geometry. Choose a technique by what must hold. See [3D models](models.md#shape-techniques) for implementations.

| Technique | What must hold |
| --- | --- |
| Geometry condition | The layout and proportions, while detail is added |
| Texture on the given mesh | The accepted mesh and required UVs |
| Refinement of the given mesh | The silhouette, while surface detail is added |
| Views rendered from the shape | The layout, when no model takes a shape |
| Pose condition and rigging onto the given skeleton | A body's skeleton |

## Techniques

### Geometry condition

Geometry conditioning guides a new mesh's layout and proportions. Supply appearance separately where required. When the endpoint exposes geometry strength, use it to control adherence.

### Texture on the given mesh

<!-- @reference [TRELLIS.2](https://github.com/microsoft/TRELLIS.2/blob/main/trellis2/pipelines/trellis2_texturing.py#L269-L295) can unwrap new UVs. [Meshy Retexture](https://docs.meshy.ai/en/api/retexture) preserves UV layout when `enable_original_uv` is enabled. -->

Use an accepted mesh and a prompt or appearance reference. Check the endpoint's preservation settings. Compare placement, vertex positions, connectivity and UVs where the deliverable requires them.

If texturing changes a required property, keep the accepted mesh. When the surfaces correspond, transfer compatible maps through a supported bake, such as [Selected to Active](https://docs.blender.org/manual/en/5.4/render/cycles/baking.html#selected-to-active). Check seams and feature alignment on the accepted mesh before use.

### Refinement of the given mesh

Use refinement on a mesh close to the intended silhouette. Check the refiner's required mesh fidelity and compare the resulting shape with the accepted source.

### Views rendered from the shape

Render depth or normals from fixed cameras. Restyle under depth control with shared references, then use a multiview model or reproject onto the shape. Generate views together or pass earlier views as context. This [image guidance](image-hints.md#several-views) preserves shape loosely.

### Bodies

Guide the shape with the skeleton's rest pose where the endpoint accepts it. Match the resulting mesh to the accepted skeleton under [rigging](../rigging.md).

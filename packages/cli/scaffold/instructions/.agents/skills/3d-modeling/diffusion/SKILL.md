---
name: 3d-modeling-diffusion
description: Generates a commissioned detail option's form with a text- or image-to-3D model.
---

# Diffusion

Generate only commissioned [detail](../../development/entities.md#detail).

1. Choose the model within the [delegated authority](../../production/project-context.md#authority-and-open-choices), under [model choice](../../production/model-choice.md) and [3D models](models.md).
2. Prepare its [image, shape or text inputs](hints.md), with dimensions and parts from the [coarse form](../coarse-forms.md) and appearance from canon references.
3. Request the settings below where the model offers them. If the service separates mesh and texture, accept the mesh first. On failure, try a cleaner input or another seed.
4. [Condition](../conditioning.md) the accepted result and compare it with the coarse form.

| Ask for | Otherwise expect |
| --- | --- |
| One subject per generation | Several subjects fused into one surface |
| [Rest pose](hints.md#pose) for a body that deforms | Fused limbs or failed automatic rigging |
| Parts generated apart, or a segmentation | Moving parts fused into one surface |
| A triangle count near the [reduction](../conditioning.md#reduction) budget | Far more triangles than any view needs |
| Separate material channels and unlit base color | Baked light or shadows |
| A real-world size and an origin at the base | An arbitrary scale and origin |

Whatever you request, expect an estimated size, an arbitrary facing, melted thin parts, loose pieces, holes and inner surfaces, and a rig that is a first guess on the model's own skeleton.

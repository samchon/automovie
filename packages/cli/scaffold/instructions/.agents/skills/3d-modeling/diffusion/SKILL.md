---
name: 3d-modeling-diffusion
description: Generates a commissioned detail option's form with a text- or image-to-3D model.
---

# Diffusion

Generate only commissioned [detail](../../development/entities.md#detail). Take dimensions and parts from the [coarse form](../coarse-forms.md) and appearance from canon references.

| Read | To |
| --- | --- |
| [Geometry condition](shape-hints.md#geometry-condition) | Preserve the coarse layout |
| [Texture on the given mesh](shape-hints.md#texture-on-the-given-mesh) | Paint a final crafted form from references |
| [Bodies](shape-hints.md#bodies) | Condition on the polygon man's joints and bind to the same skeleton |
| [Rendered views](shape-hints.md#views-rendered-from-the-shape) | Restyle [turnaround views](../../image/turnaround-views.md) of the coarse form under [image hints](image-hints.md) when the model accepts images but no shape |
| [Text prompts](prompts.md) | Use the record's wording when it is the only input |

Choose a model with the user, consulting [3D models](models.md) for options. Record it in [project context](../../production/project-context.md) and prepare the [request](request.md).

Freeze each accepted result under [media records](../../production/media-records.md#files). [Condition](../conditioning.md) it for the entity and compare both [detail settings](../../development/entities.md#detail).

# Generating a form

Generate only commissioned [detail](../../development/entities.md#detail).

1. Follow [model choice](../../production/model-choice.md) to select a [3D model](models.md) within [delegated authority](../../production/project-context.md#authority-and-open-choices).
2. Prepare its [image, shape or text inputs](hints.md), with dimensions and parts from the [coarse form](../coarse-forms.md) and appearance from canon references.
3. Request the settings below where supported. If the service separates mesh and texture, accept the mesh first. Diagnose failures across the [round](../../development/workflow.md#rounds) before retrying with a cleaner input or another seed.
4. [Condition](../conditioning.md) the accepted result and compare it with the coarse form.

| Ask for | Check for |
| --- | --- |
| One subject per generation | Several subjects fused into one surface |
| [Rest pose](hints.md#pose) for a body that deforms | Fused limbs or failed automatic rigging |
| Separate parts or segmentation | Moving parts fused into one surface |
| A triangle target only when [measurements establish a budget](../conditioning.md#reduction) | Excess drawing cost in the required views |
| Separate material channels and unlit base color | Baked light or shadows |
| A real-world size and an origin at the base | An arbitrary scale and origin |

Even with these settings, expect estimated dimensions and arbitrary facing. Check both, and look for distorted or melted thin parts, loose pieces, holes and inner surfaces. Treat a rig on the model's own skeleton as provisional.

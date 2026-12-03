# Request

Ask for these settings where the model offers them:

| Ask for | Otherwise expect |
| --- | --- |
| One subject per generation | Several subjects fused into one surface |
| Rest pose | Fused limbs or failed automatic rigging |
| Parts generated apart | Moving parts fused into one surface |
| The final triangle count | Far more triangles than any view needs |
| Separate material channels and unlit base color | Baked light or shadows |
| A real-world size and an origin at the base | An arbitrary scale and origin |

Set deforming bodies' [rest pose](image-hints.md#pose). Separate moving parts by generation or segmentation. Use [Conditioning](../conditioning.md#reduction) for the final triangle budget.

No request prevents these, so expect them in every result:

- a size that is only the model's estimate;
- an arbitrary facing;
- melted thin parts, loose pieces, holes and inner surfaces;
- a rig that is a first guess on the model's own skeleton.

Accept the mesh before requesting texture if the service separates those steps. On failure, try a cleaner input or another seed. Record the accepted result under [Conditioning](../conditioning.md#frozen-source).

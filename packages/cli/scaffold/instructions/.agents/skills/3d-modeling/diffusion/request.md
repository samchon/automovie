# Request

Ask for these settings where the model offers them:

| Ask for | Otherwise expect |
| --- | --- |
| One subject per generation | Several subjects fused into one surface |
| [Rest pose](image-hints.md#pose) for a body that deforms | Fused limbs or failed automatic rigging |
| Parts generated apart, or a segmentation | Moving parts fused into one surface |
| A triangle count near the [reduction](../conditioning.md#reduction) budget | Far more triangles than any view needs |
| Separate material channels and unlit base color | Baked light or shadows |
| A real-world size and an origin at the base | An arbitrary scale and origin |

No request prevents these, so expect them in every result:

- a size that is only the model's estimate;
- an arbitrary facing;
- melted thin parts, loose pieces, holes and inner surfaces;
- a rig that is a first guess on the model's own skeleton.

Accept the mesh before requesting texture if the service separates those steps. On failure, try a cleaner input or another seed. Record the accepted result under [Conditioning](../conditioning.md#frozen-source).

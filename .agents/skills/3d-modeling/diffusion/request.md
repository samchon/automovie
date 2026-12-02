# Request

Specify the properties the asset needs. Use the endpoint's settings where available.

| Ask for | Check for |
| --- | --- |
| One subject per generation | A distinct subject |
| Rest pose | Limbs separated where the rig needs them |
| Parts generated apart | Each moving part as a separate piece |
| The triangle budget | Counts within the required budget |
| Separate material channels | Unlit base color and usable maps |
| Required units, facing, placement and pivots | Measured scale and alignment |

Set deforming bodies' [rest pose](image-hints.md#pose). Separate moving parts by generation or segmentation. Use [Conditioning](../conditioning.md#reduction) for the final triangle budget.

Inspect thin parts, loose pieces, holes and interior faces where they affect the required form. If the asset needs a rig, verify its joints and weights against the required skeleton and motions.

Accept the mesh before requesting texture if the endpoint separates those steps. Repair an input or setting that caused the failure. Try another seed when the endpoint exposes it and the failure plausibly varies by take. Record the accepted result under [Conditioning](../conditioning.md#frozen-source).

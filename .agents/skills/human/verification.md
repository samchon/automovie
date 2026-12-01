# Human verification

## Form and measurements

Verify realistic skin through visual debugging. Open matched clay, curves over clay and close views of the generated part, its neighbours and the assembled figure yourself, for every affected region. Inspect silhouettes, anatomical landmarks, recesses and contact folds. Record the exact revision, input, camera and reason for each decision. Locate problems in those images with measurements at their anatomical sites and capture diagnostics, and record them with the visual evidence. [Inspecting a form](../3d-modeling/inspection.md) · [Correction rounds](../visual-debugging/correction-rounds.md).

Compare against the accepted assembly in its accepted pose, with matched cameras and lighting. Capture neutral separately when the change affects a joint.

Judge the shape by its anatomy, silhouette, fold flow and shared boundaries; exemplar differences are only diagnostic. Adopt a shape replacement only when it has a stronger scientific basis and visibly improves the changed form without degrading its neighbours. Between two such replacements, prefer fewer conic loft curves. [Anatomical consistency](../../../packages/human/docs/testing/consistency.md).

## Shared connections

Inspect the original boundary and jets on both sides under their frame and parameter maps. Check the preserved adjacent domains and every applicable premise in the engine's admission path before the full fit. For a parameterized connection, render the ordinary case and the affected parameter's declared bounds through the same neighbouring owners. Inspect the realized connection with its neighbours through the same cameras. [Human connections](construction.md#connections).

## Sources and capture

Use explicitly licensed public references. Record the exact asset, revision, frame, pose and scale. Keep reference assets and capture outputs out of commits. [Public reference](../../../packages/human/docs/testing/consistency.md#public-reference).

Keep inspection logic in the package's tracked tools, and capture with them into a folder outside the repository, set with `--out`.

Keep realistic Human checks in the viewer and capture tools. Add no automated cases for realistic Human geometry, including fixture-driven shape and capture assertions. Keep shared engine operator tests and polygon-man verification with their own owners.

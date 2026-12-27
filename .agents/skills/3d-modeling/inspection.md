# Inspecting a form

## Measures

All checks must pass before acceptance. [Screen](../visual-debugging/capture.md#screening) the form and inspect defects even when checks fail.

- For a form declared in code, write and check its `IAutoMovieFormExpectation`.
- For intended closed solids, verify closed-manifold topology with zero open boundary edges and one connected component per solid shell.
- For an adopted asset, check a dimension you know.
- Measure clearances an action or view depends on between placed surfaces at drawn frames. Overlapping bounds cannot prove contact. A collider that fails to enclose its surface cannot prove clearance.
- For a form standing, leaning or hanging at rest, stage each contact as a relation. Read its bodies' `support` limit in the report, which lists only misses and untested cases. It accounts for weight and contact friction on any plane. Forms without declared contacts go untested. Report untested support as unverified.

## Pictures

- Inspect every state the form can take in [correction rounds](../visual-debugging/correction-rounds.md).
- If several landmarks are off together, match the camera before changing the form.

## Export

Open the export in the recipient's tool. Report what was baked, changed or omitted. Never deliver a loss without user authorization.

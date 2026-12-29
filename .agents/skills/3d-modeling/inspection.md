# Inspecting a form

## Measures

All checks must pass before acceptance. [Screen](../visual-debugging/capture.md#screening) the form and inspect defects even when checks fail.

- For a form declared in code, write and check its `IAutoMovieFormExpectation`.
- For intended closed solids, verify closed-manifold topology with zero open boundary edges and one connected component per solid shell.
- For an adopted asset, check a dimension you know.
- At drawn frames, measure the gap between placed surfaces for each clearance an action or view depends on. Overlapping bounds cannot prove contact. A collider that fails to enclose its surface cannot prove clearance.
- For a form standing, leaning or hanging at rest, stage each contact as a relation. Read the bodies' `support` limit in the staging report. It accounts for weight and contact friction on any plane.
- Report untested support as unverified, including when no contacts are declared. The staging report lists only missed and untested limits.

## Pictures

- Inspect every state the form can take in [correction rounds](../visual-debugging/correction-rounds.md).
- If several landmarks differ from the reference together, match the camera before changing the form.

## Export

Open the export in the recipient's tool. Report what was baked, changed or omitted. Never deliver a loss without user authorization.

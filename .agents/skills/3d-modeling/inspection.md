# Inspecting a form

## Measures

Require every applicable check for acceptance. During visual verification, [screen](../visual-debugging/capture.md#screening) the form and inspect defects even when other checks fail.

- For a form declared in code, write its `IAutoMovieFormExpectation` before verification and check the form against it.
- For intended closed solids, verify closed-manifold topology with zero open boundary edges and one connected component per solid shell.
- For an adopted asset, check a dimension you know.
- At drawn frames, measure the gap between placed surfaces for each clearance an action or view depends on. Never infer contact from overlapping bounds or clearance from a collider that fails to enclose its surface.
- For a form standing, leaning or hanging at rest, stage each contact as a relation and check weight and contact friction on each support plane with its `support` limit.
- Report missed or untested support as unverified, including when no contacts are declared.

## Pictures

- In [correction rounds](../visual-debugging/correction-rounds.md), inspect every required enumerated state and combination. For continuous parameters, inspect requested poses, range endpoints, transitions and extrema. Certify any required continuous limit over the full interval with an outward-rounded bound covering the interval.
- Distinguish the generating parts, assembled form and finished appearance. Apply the [human subject safeguards](../visual-debugging/capture.md#human-subjects) to every view of a person.
- If several landmarks differ from the reference together, match the camera before changing the form.

## Export

Open the export in the recipient's tool. Report what was baked, changed or omitted. Never deliver a loss without user authorization.

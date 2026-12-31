# Verify a faulty place

Give one input a [faulty value](../place-design/principle.md#faulty-values) and compare valid and faulty places in fresh sessions, then repeat the edit in a session that can reuse the previous result. Require the same pieces and findings in both comparisons.

Check the returned value, errors and warnings separately, verifying which pieces remain or are absent, matching each expected finding by kind and location and rejecting unexpected findings.

For a failed `parts.stage` or `parts.scene` call, require `value: null` and no live handle, and verify that `motion` retains any drawable motion the compiler could build and is absent when it could build none.

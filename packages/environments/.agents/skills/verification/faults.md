# Verify a faulty place

Give one input a [faulty value](../place-design/principle.md#faulty-values). Compare the valid and faulty places in fresh sessions. Repeat the edit in a session that can reuse the previous result. Require the same pieces and findings in both comparisons.

Check the returned value, errors and warnings separately. Verify exactly which pieces remain and which are absent. Match each expected finding by kind and location and reject unexpected findings.

For a failed `stage` or `scene`, require `value: null` and no live handle. Check that `motion` retains any drawable motion the compiler could build and is absent when it could build none.

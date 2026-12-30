# Human preparation

Prepare joint frames, section curves and contact sites separately from mesh, binding and appearance.

Start every realistic construction from the person's parameters, including repeats and undo. Recompute anthropometry, complete and reconcile measurements, and admit the parameters on each request. For generated bones, repeat placement and rebuild the anatomical skeleton. For measured bones, read both the T and bind postures and rebuild the skeleton.

Repeat this calibration even for a standalone `skinPreparation` request. When the caller supplies a calibration directly for archive creation, start from those values and build the skin afresh.

For each surface request, construct and register the [complete anatomical surface](regions.md#construction) from every part. Keep sketch and loft data independent of any viewer or capture.

For `bodySections`, stop at the registered surface and prepare its upright cuts. For a finished skin, continue through trimming and produce all positions, indices and final normals at full density before binding. Decode existing archives separately.

Share common calculations within that call only. Never start from a previous result, a prebuilt figure or a cached region. Reuse valid results only in separate measurement and rig queries. Limit them to the work they need.

## Joint frames

For a generated skeleton, read admission, placement and anatomical stations once. Pass the same values and findings to jaw preparation. Use one set of zero-angle link transforms for end targets and allowed rest overlaps.

Fit both dental arches for clearance before retaining the central incisors and ordered findings for the hinge. In separate rig queries only, share this fit while dentition, sex, accuracy and exact lip landmarks agree. Recheck the lips after chest edits. Allow a dental edit to leave the anatomical head layout unchanged, but pass the full head to custom feature builders.

Separate the shoulder's swing boundary from each joint's free ranges and rest placement. For [reuse across edits](../../../../../.agents/skills/optimization/reuse.md#key), distinguish the side, girdle axis, reference direction and coupling between arm elevation and girdle rotation.

## Mesh transfer

At each detail level, [share one topology](../../../../../.agents/skills/optimization/work.md#representation) across figures whose parts meet along the same seams. Share the connectivity rules and vertex correspondence across seams. For each fresh realistic construction that produces a mesh, generate its indices from those rules without reading a previous construction's results.

Fit positions and weights to each person's measurements, including differences between sides.

Check the fitted skin against the complete target surface. Verify vertex positions, normals and winding. Check that corresponding vertices still describe the same anatomical landmarks on both sides.

## Stored precision

Fit to the rounded values the runtime reads.

- Round skin weights to stored precision before baking corrections, morph targets or self-contact.
- Round rest positions and normals before fitting tongue contacts.

## Archive checks

Require the decoded skin to match a freshly prepared skin bit for bit for the requested data. Re-encode with the same options and require identical bytes.

Allow omitted material coordinates only in a draw-only archive. Require identical meshes and posed positions. Verify that coordinate lookup and self-contact preparation reject the omission.

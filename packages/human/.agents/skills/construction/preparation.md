# Human preparation

Prepare joint frames, section curves and contact sites separately from mesh, binding and appearance.

Start every realistic construction from the person's parameters, never from a previous result, prebuilt figure or cached region, including repeats, edits and undo. Recompute anthropometry, complete and reconcile measurements, admit parameters and rebuild the anatomical skeleton on each request, including standalone `skinPreparation`. When archive creation receives an explicit calibration, build the skin afresh from those values. Share calculations within one call only. Reuse cross-call results only in separate measurement and rig queries, limited to the work they need.

For each surface request, construct and register the [complete anatomical surface](regions.md#construction) from every part, independent of any viewer or capture. Stop at the registered surface and upright cuts for `bodySections`.

For finished skin, continue through trimming to full-density positions, indices and final normals before binding. Decode existing archives separately.

## Joint frames

- For a generated skeleton, compute admission, placement and anatomical stations once, pass the same values and findings to jaw preparation and share one set of zero-angle link transforms for end targets and allowed rest overlaps.
- Fit both dental arches for clearance before retaining the central incisors and ordered findings for the hinge. In separate rig queries only, reuse this fit while dentition, sex, accuracy and exact lip landmarks agree, rechecking lips after trunk edits. Keep dental edits independent of anatomical head layout while passing the full head to custom feature builders.
- Separate the shoulder's swing boundary from each joint's free ranges and rest placement. Key [reuse across edits](../../../../../.agents/skills/optimization/reuse.md#key) by side, girdle axis, reference direction and arm-elevation-to-girdle coupling.

## Mesh transfer

At each detail level, [share one topology](../../../../../.agents/skills/optimization/work.md#representation) across figures whose parts meet along the same seams. Share connectivity rules and vertex correspondence across seams, and generate indices freshly from those rules on each realistic construction without reading prior construction results.

Fit positions and weights to each person's measurements, including bilateral differences. Check vertex positions, normals, winding and bilateral landmark correspondence against the complete target surface.

## Stored precision

Fit to the rounded values the runtime reads: round skin weights before baking corrections, morph targets or self-contact, and round rest positions and normals before fitting tongue contacts.

## Archive checks

Require decoded skin to match freshly prepared skin bit for bit for the requested data, and re-encoding with the same options to produce identical bytes.

Allow omitted material coordinates only in a draw-only archive. Require identical meshes and posed positions, and verify that coordinate lookup and self-contact preparation reject the omission.

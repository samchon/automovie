# Check model dependencies

Record which queries run after each edit and undo. Compare measurements and ordered findings with a fresh calculation.

- Rename the joints in a hierarchy and update their references. Hold [draw inputs](../numerics/draws.md) fixed and require unchanged values. Test edits to seeded identifiers separately against a fresh calculation.
- Move a parent and check child placements and clearances.
- Change appearance alone and require zero geometry builds.
- Move an attachment site and require unchanged independent shapes.
- Supply a malformed color swatch. Require an assembly finding identifying the color and its value. Preserve the shapes, valid material fields and other materials.

## Placement and stops

Distinguish a missing or nonunique solution from a nearest value returned with a finding. Expect no inclination for a zero displacement. When a perpendicular offset equals the requested distance, expect zero remaining distance. When it exceeds the request, expect the same zero with a finding.

For an axis stop defined by a moving point and a fixed plane, check that point against the plane. Verify clearance of the complete solids separately when requested.

For a cast local to one leaf, use the same stop frame as for a placed anchor. Check a rotated stop and a missed ray. Reject casts that require unavailable parts, contacts or assembly bounds. Verify plain offsets separately.

## Rig preparation

- Request joints and attachment sites on an open surface. Verify their frames against the authored transforms.
- Count zero volume integrations, part mass evaluations and inertia aggregations during preparation and seeking.

# Archetype models

## Model compiler boundary

Trace each [role and choice](catalog.md#declaration-and-composition-coverage) from the family's SDK declarations through its public callers. Show where the author declares each variant and control and where the compiler derives the result.

Name the template each preset fills. Use no template for garments or subjects without a matching relation.

- For a reusable part, primitive, sketch or relation, give the units, local frame, input ranges and public outputs. Show how an independent caller binds or replaces it using only that interface.
- For an assembly or whole model, trace each child, connection, joint, control, coupling and site to the public names it uses. Check explicit symmetries. Rotate the parent and verify that hinges turn about the port's local `+Y` and slides follow it.

## No hidden calculation

Trace each declaration through its API calls to the parts, dimensions, joints, materials and relations it states. Follow helpers, callbacks, choice tables and fallbacks.

Declare symbolic relations and constraints. Leave sampling, fitting, placement, meshing, mass integration, motion and clearance to their owners.

Mark `satisfied: false` for any [local domain calculation](../construction/principle.md#recognize-a-bypass) or hidden input repair.

Verify that an inactive choice contributes no constraints, mass or usable sites and that a reference never overrides an explicit value.

## Feature promise test

Check [variation and cost](catalog.md#variation-and-cost) in the finished composition. Verify joint limits and contact sites. Check closure of the surface and mass when the model's use requires them.

Exercise the relation through an independent caller and the assembled model through its controls, including coupled motion. Check fit, usable surfaces and travel at the limits and between them.

For optional, mirrored and repeated parts, verify presence, handedness, site frames and identity. Distinguish one unkeyed use, empty copies, keyed copies and repetition along a course. Reorder copies and verify their keys. Require rejection of simultaneous `copies` and `course`.

Compare inherited and overridden [detail](../construction/detail.md) with the low default. Check each promised drawing and each requested seam with both ends in high detail. Identify solids that use their physical shape in both modes. Verify unchanged dimensions, physical cells, ports, axes, sites, mass and inertia.

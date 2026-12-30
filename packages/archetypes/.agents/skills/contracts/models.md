# Archetype models

## Model compiler boundary

Show where the author declares each model variant and control and where the compiler derives the result.

Name the [template](../construction/composition.md#write-a-preset) each preset fills. Use no template for garments or subjects without a matching relation.

Follow each child, connection, joint, coupling and site by its public name. For a rigged actor, include the body plan, rest frames, axes and limits. Leave human figure generation to Human and actions and timing to Motions.

A thing may expose its own surfaces, openings, fittings and fixed paths. Leave the place graph, world placement and routes of the whole thing to the caller and Environments. Independent rooms and floors inside a vehicle also belong to its place.

For a way across a model, identify the caller's place anchors at `from` and `to`. Trace the model's ordered local points between them, its direction of travel and any joints that gate passage.

## No hidden calculation

For a reusable part, primitive, sketch or relation, identify its units, local frame, input ranges and public outputs. Show how an independent caller binds or replaces it through that interface.

For each public operation of a model, primitive or template, trace every role, choice, variant and control from its SDK declaration through its actual callers to the compiled result. Identify who consumes each returned value and the compiled result. Include callers and consumers in other packages.

Follow calls and references through aliases, registrations, helpers, tables, callbacks and fallbacks. Report every untraced path, reference, caller or consumer.

A builder may delegate to its own implementation. Compose other builders only through [permitted public APIs](../construction/files.md#primitive-and-template-bodies). Reject calls to another builder's private implementation even when they perform no calculation.

Show where the builder selects, names and connects declarations. Identify the owner that evaluates each symbolic relation. Reject [local solutions](../construction/principle.md#recognize-a-bypass) and hidden input repairs. Verify that references preserve explicit values and inactive choices contribute no constraints, mass or usable sites.

For models, trace dimensions, parts, materials, joints and constraints to public declarations. Leave sampling, placement, meshing, mass integration, motion and clearance to the compiler and engines.

For garments and coverings, trace the [cut](../garments/composition.md), material, seams, openings, supports, closures and layer order to their declarations. Preserve the cut during fitting. Leave deformation and drape to the engines.

## Feature promise test

Exercise each relation through an independent caller and each control in the finished model. Audit [variation and cost](catalog.md#variation-and-cost) separately across the catalog.

Check fit, coupled motion, joint limits, travel, contact sites and usable surfaces at and between limits. Verify surface closure for closed solids and mass for uses that depend on it.

Check explicit symmetries. Rotate the parent and verify that hinges turn about the port's local `+Y` and slides follow it. Move a receiving frame and check the attached part through its travel. Break a reference and verify the finding identifies the affected end.

For a way, test travel in both directions through the public composition. Verify that exactly the declared directions pass when open. An omitted direction permits both. If joints gate the way, vary them and verify that closing the gate blocks travel.

For paired fittings, match the sites, leaf order and motion on both sides of each entrance.

For a [dressing](../garments/fit.md), check seam alignment, opening passage, support after release and requested coverage in each required closure state. Distinguish uncovered from unresolved areas. Check clearance against the wearer and between layers. Repeat after a layer change and on a second wearer with the same cuts.

For optional, mirrored and repeated parts, verify presence, handedness, site frames and identity. Distinguish one unkeyed use, empty copies, keyed copies and repetition along a course. Reorder copies and verify their keys. Require rejection of simultaneous `copies` and `course`.

Compare inherited and overridden [detail](../construction/detail.md) with the low default. Check each promised drawing and each requested seam with both ends in high detail. Identify solids that use their physical shape in both modes. Verify unchanged dimensions, physical cells, ports, axes, sites, mass and inertia.

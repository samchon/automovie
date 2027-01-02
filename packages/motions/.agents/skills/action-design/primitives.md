# Write a primitive

Declare one outcome shared by several actions without naming an action. Reuse a primitive when only the target, side or instant changes.

Declare target positions and orientations, paths, cycles, phase poses (`AutoMovieMotionPosture.phase`), attachment intervals, free axes and timing dependencies.

Take the body, moving side or surface, target and instants as inputs, referencing the target rather than copying its position.

Expose remaining author [choices](variation.md), leave other freedoms open and never pin an unconstrained part at zero.

Locate parts through the body's sites, joints and measures. Keep props at their actual size.

## Contacts

Check each site's outward and surface axes before orienting a part against it, and determine whether the site lies on the surface or centerline.

For each contact, specify surface and target, support, instants, allowed turns and slides, and any tolerance overriding the staging default.

Name obstacles to avoid and parts that may assist.

Define each grip once instead of prescribing joint angles in each action, and declare [changes of holder](coordination.md#props-and-garments).

[Check the declaration](../verification/declarations.md) across inputs and bodies.

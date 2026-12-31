# Rig and moving skin

## Joints

Derive centers and axes from landmarks in the parent's anatomical frame. Pass the anatomical skeleton through Compiler to Kinematics for motion rig assembly. Check that the pivot, axis and skin region still correspond after measurement edits. Verify handedness and positive flexion on both sides.

Meet motion requirements with general rig values for every person, such as limits, masses, couplings and contact sites. Never add a value or branch specific to one motion.

If no [shared rig type](../../../../interface/.agents/skills/types/rigs.md) fits, request the capability from Interface under [Interface admission](../../../../interface/.agents/skills/types/admission.md).

## Skin that bends

- Derive weights directly from each surface point's anatomical region, position and corresponding joints and ranges. Request surface binding from Geometry. Where the correspondence leaves weights undetermined, select a [binding method](../../../../../.agents/skills/3d-modeling/rigging.md#binding) such as heat from visible bones.
- Center a hinge weight transition on the rest bisector plane, size it from local radius and permitted bend, and keep both shafts straight beyond it.
- Preserve the same weights on texture copies of a physical vertex. Keep opposing margins independent even when they touch.
- Check that weights sum to one and only the intended bones influence each region. Correct the correspondence, bone segments, axes or ranges instead of patching local weights.
- Drive corrections by the responsible joint angles or relative surface displacement. Express their extent as a fraction of the limb. Keep strength independent of mesh density.
- Before mirroring a fold, verify reciprocal vertex pairs and reflected positions on both sides after shape edits. Compute the folds separately if an unmatched vertex can affect either one.
- In hinge self-contact, keep the free side fixed, flatten fully pressed sections and round only the contact entry.
- Check folds, collapsed faces, self-intersections and local volume throughout bends, even within joint limits.
- Measure gap, slip and penetration on the final skin in posed joint frames after the last solver step. Report unreadable depth as unknown.
- Supply `@automovie/physics` with the wearer's surface, measurements and joint frames in the delivered pose for garment simulation.

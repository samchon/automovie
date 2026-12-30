# Rig and moving skin

## Joints

Derive centers and axes from landmarks in the parent's anatomical frame. Pass the anatomical skeleton through Compiler to Kinematics for motion rig assembly. Check that the pivot, axis and skin region still correspond after measurement edits. Verify handedness and positive flexion on both sides.

Meet motion requirements with general rig values for every person, such as limits, masses, couplings and contact sites. Never add a value or branch specific to one motion.

If no [shared rig type](../../../../interface/.agents/skills/types/rigs.md) fits, request the capability from Interface. Follow [Interface admission](../../../../interface/.agents/skills/types/admission.md) for the declarations required before compiler implementation.

## Skin that bends

- Derive weights directly from each surface point's anatomical region, position and corresponding joints and ranges. Request surface binding from Geometry. Where the correspondence leaves weights undetermined, select a [binding method](../../../../../.agents/skills/3d-modeling/rigging.md#binding) such as heat from visible bones.
- At a hinge between two shafts, center the weight transition on their rest bisector plane. With dual-quaternion blending, size the transition from the inner section radius and the angular change per unit weight over the permitted bend. Keep both shafts straight beyond the transition.
- Preserve the same weights on texture copies of a physical vertex. Keep opposing margins independent even when they touch.
- Check that weights sum to one and only the intended bones influence each region. Correct the correspondence, bone segments, axes or ranges instead of patching local weights.
- Drive corrections by the responsible joint angles or relative surface displacement. Express their extent as a fraction of the limb. Keep strength independent of mesh density.
- Before mirroring a fold, verify reciprocal vertex pairs and reflected positions on both sides after shape edits. Compute the folds separately if an unmatched vertex can affect either one.
- For self-contact at a hinge, round the transition into contact only where skinning shifts a point along the shaft. Limit the transition by the axial shift and the deepest indentation. Keep the free side fixed and fully pressed sections flat.
- Check folds, collapsed faces, self-intersections and local volume throughout bends, even within joint limits.
- Measure gap, slip and penetration on the final skin in posed joint frames after the last solver step. Report unreadable depth as unknown.
- Supply `@automovie/physics` with the wearer's surface, measurements and joint frames in the delivered pose for garment simulation.

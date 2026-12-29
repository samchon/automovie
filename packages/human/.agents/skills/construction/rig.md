# Rig and moving skin

## Joints

Derive centers and axes from landmarks in the parent's anatomical frame. Check that the pivot, axis and skin region still correspond after measurement edits. Verify handedness and positive flexion on both sides.

Meet motion requirements with general rig values for every person, such as limits, masses, couplings and contact sites. Never add a value or branch specific to one motion.

If no rig type fits, request a shared capability from Interface.

- Demonstrate that two different actions and two bodies with different joint hierarchies can use the proposed type by changing only values.
- Define the type without naming an action, body, part or kind of object or place.
- Exclude ambiguous or meaningless combinations.

## Skin that bends

- Derive weights from the person's surface, joints and ranges using heat from each bone visible to the skin. Correct bone segments, axes or ranges instead of patching local weights.
- Drive corrections by the responsible joint angles or relative surface displacement. Express their extent as a fraction of the limb. Keep strength independent of mesh density.
- Check folds, collapsed faces, self-intersections and local volume throughout bends, even within joint limits.
- Measure gap, slip and penetration on the final skin in posed joint frames after the last solver step. Report unreadable depth as unknown.
- Supply `@automovie/physics` with the wearer's surface, measurements and joint frames in the delivered pose for garment simulation.

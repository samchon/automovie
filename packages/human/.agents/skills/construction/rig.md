# Rig and moving skin

## Joints

Derive centers and axes from landmarks in the parent's anatomical frame, so that a changed measure moves the joint with the skin around it. Check handedness and positive flexion on both sides. A matching joint name does not make the pivot, axis and material region correspond.

Never add a value or branch to the rig for one motion. When a motion needs something the rig lacks, add it for every person as a value of the general rig types, such as a joint, limit, mass, strength, frame, coupling, loose part or contact site. If no type can hold it, apply the [type test](../../../../interface/.agents/skills/types/SKILL.md#test-a-type) to the missing type.

## Skin that bends

- Derive the weights from the person's own surface, joints and ranges, by the heat that each bone gives to the skin that sees it. Correct a wrong weight through the pieces of its bones, their axes or their ranges, never at a place on the skin.
- Drive corrections from the joint angles or relative surface displacement that cause the deformation. State their reach as a share of the limb, and make their strength independent of the mesh's density.
- Check folds, collapsed faces, self-intersection and local volume across bends. A pose within the joint range can still compress tissue beyond the available space.
- Measure gap, slip and penetration on the final posed skin, after the last solver step and in the frames of its posed joints. Report a depth that cannot be read as unknown, never as zero.
- Give the garment simulation of `@automovie/physics` the wearer's surface, measures and joint frames for the delivered pose, not for the rest pose alone.

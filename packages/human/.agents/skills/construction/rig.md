# Human rig

## Joint frames

Derive centres and axes from landmarks in the parent's anatomical frame. After reflection, check handedness and positive flexion on both sides. Relate the measured posture to the binding posture, because a matching joint name does not make the pivot, axis and material region correspond.

The engine receives joints, axes, neutral transforms and limits as data and knows no human. Never add a value or branch to the rig for one motion. When a motion needs something the rig lacks, add it as a value of the general rig types, such as a joint, limit, mass, strength, frame, coupling, loose part or contact site, for every person. If no type can hold it, apply the [type test](../../../../interface/.agents/skills/types/SKILL.md#test-a-type) to the missing type.

## Binding

Define each region's binding during construction and keep [surface correspondence](../../../../../packages/cli/scaffold/instructions/.agents/skills/3d-modeling/modularization.md#surface-correspondence) through joins and trims. Weights belong to a row's original station and phase, also when only its copy survives.

Drive corrections from the joint angles or relative surface displacement that cause the deformation. Check folds, stretch, collapsed or reversed faces, self-intersection and local volume, measured between the same cuts, across bends under [rigging](../../../../../packages/cli/scaffold/instructions/.agents/skills/3d-modeling/rigging.md). A pose within the joint range can still compress tissue beyond the available space.

Measure gap, slip and penetration on the final posed skin, after the last solver step.

## Garment wearer

- **Clearance:** a trial during the solve may come closer to the skin than the required clearance, but it must never cross the skin.
- **Support:** find the contacts again at the delivered pose and solve for their forces from the current normals. Reactions on the solver's frozen contact planes prove no support at new contacts. The forces must balance every free particle within the residual limit.
- **Pressure:** without calibrated material response and contact forces, leave pressure unverified.
- **Coverage:** clip a partially required skin face at the material boundary, and take interior witnesses from the clipped part.

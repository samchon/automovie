# Human rig

## Joint frames

Derive centres and rotation axes from landmarks in the parent's anatomical frame. Name a degenerate landmark plane in a finding. After reflection, check handedness and positive flexion on both sides. Finish the anatomical neutral and bind before posing.

Give motion the same joint identities, axes, neutral transforms and limits used to bind the body. The [engine](../../../../../.agents/skills/project/SKILL.md#general-engine) receives them as data. Never add a value or branch to the rig for one motion. When a motion needs something the rig lacks, add it as a value of the general rig types, such as a joint, limit, mass, frame or contact site, for every person. If no type can hold it, apply the [type test](../../../../interface/.agents/skills/types/SKILL.md#test-a-type) to the missing type.

Test angular limits separately from interference between body surfaces. A pose within the joint range can still compress tissue beyond the available space.

## Binding

Define each region's binding during construction. Distinguish the source surface from the driving joints. Keep [surface correspondence](../../../../../packages/cli/scaffold/instructions/.agents/skills/3d-modeling/modularization.md#surface-correspondence) through joins and trims.

Relate the measured posture to the posture used for binding. A matching joint name alone cannot establish that the pivot, axis and material region correspond.

Evaluate weights only for surviving rows at their original station and phase. Follow the final remap even when a copy survives without its source.

Require nonnegative weights summing to one at storage precision. Check joint indices and pose combinations under [rigging](../../../../../packages/cli/scaffold/instructions/.agents/skills/3d-modeling/rigging.md).

## Joint deformation

Drive corrections from the joint angles or relative surface displacement that cause the deformation. Inspect folds on the compressed side and stretch on the extending side.

Compare local volumes across bends using the same anatomical cuts and closure convention. Check for self-intersection.

## Contact projection

Check triangle area and winding against the local surface orientation at rest and after deformation. If a solver step collapses or reverses an incident face, shorten it or leave it out. Recheck clearance after shortening.

Remeasure gap, slip and penetration on the final posed skin in the contact frame. Compare those readings with the contact profile through engagement and release.

## Garment wearer

Read wearer sections and bind posed garment-follow anchors against the same shared skeleton and rest-to-posed surface correspondence. Keep garment binding separate from neutral skin construction.

Check the services that settle a garment cut on the wearer:

- **Clearance:** a trial during the solve may come closer to the skin than the required clearance, but it must never cross the skin.
- **Support:** reactions computed on the solver's frozen contact planes cannot prove support at new contacts. Find the contacts again at the delivered pose. Solve for their compressive forces from the current normals and recompute any sliding friction from the current slip. Require the recovered forces to balance every free particle within the residual limit.
- **Pressure:** without calibrated material response and contact forces, leave pressure unverified.
- **Coverage:** clip a partially required skin face at the material boundary and choose interior witnesses from the clipped corners. A witness computed in the original triangle can lie outside the required patch.

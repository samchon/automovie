# Human rig

## Joint frames

Derive each centre and rotation axis from named landmarks in the parent's anatomical frame. Reject a degenerate landmark plane. Check handedness and the direction of positive flexion on both sides after reflection. Give motion the same joint identities, axes, neutral transforms and limits used to bind the body.

Test angular limits separately from interference between body surfaces. A pose within the joint range can still compress tissue beyond the available space.

## Binding

Assign each generated region a binding rule during construction. Distinguish the surface that supplies its coordinates from the joints that drive it. Carry [surface correspondence](../../../../../.agents/skills/3d-modeling/modularization.md#surface-correspondence) through joins and trims.

Evaluate weights only for surviving rows using their original station and phase. Follow the final remap even when a copy survives without its source row. Give all display copies of one physical point identical weights and corrective displacement. Check coincidence after deformation.

Require finite, nonnegative weights summing to one at storage precision. Check joint indices and pose combinations under [rigging](../../../../../.agents/skills/3d-modeling/rigging.md).

## Joint deformation

Drive corrections from the joint angles or relative surface displacement that cause the deformation. Check folding on the compressed side and stretch on the extending side. Compare local volumes across bends using the same anatomical cuts and closure convention. Check for self-intersection.

Check triangle area and winding at rest and after deformation against the local surface orientation in each pose. Before accepting a contact projection, reduce the step or refuse it if any incident triangle collapses or reverses. Recheck clearance after reducing the step.

Remeasure gap, slip and penetration on the final posed skin in the contact frame. Compare those readings with the contact profile through engagement and release.

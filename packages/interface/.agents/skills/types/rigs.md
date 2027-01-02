# Motion and rig types

Limit the motion and rig vocabulary in declarations and compiled results to these elements.

- Joint hierarchies with limits and authored poses
- Frames, curves, target positions and orientations, clocks and dependencies
- Constraints with priorities and tolerances
- Attachments with referenced anchors, local offsets, acquisition and release times

Include the [state needed to continue motion](../domains/continuation.md) and the [result and findings](../findings/results.md) required by each operation.

Express actions, bodies and body parts as values, never as dedicated types, union variants, fields or string literals.

Reuse the same rig types for [generated figures](registries.md) and other bodies.

Separate written channels from referenced targets. Preserve incoming placement for an axes-only change. If a visible outcome requires more rig data, add a general value any body can supply.

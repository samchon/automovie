# Motion and rig types

Limit the motion and rig vocabulary in declarations and compiled results to these elements.

- Joint hierarchies with limits and masses
- Frames, paths, time and dependencies
- Constraints with priorities and tolerances
- Contacts and attachments with start and end times

Include the [state needed to continue motion](../domains/continuation.md) and the [result and findings](../findings/results.md) required by each operation.

Express actions, bodies and body parts as values, never as dedicated types, union variants, fields or string literals.

Reuse the same rig types for [generated figures](registries.md) and other bodies.

If a law needed for the picture requires more rig data, add a general value any body can supply.

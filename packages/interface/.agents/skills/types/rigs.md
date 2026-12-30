# Motion and rig types

Limit the motion and rig vocabulary in declarations and compiled results to these elements.

- Joint hierarchies with limits and masses
- Frames, paths, time and dependencies
- Constraints with priorities and tolerances
- Contacts and attachments with start and end times

Include the [state needed to continue motion](../domains/continuation.md) and the [result and findings](../findings/results.md) required by each operation.

Express actions, bodies and body parts as values such as parameters, paths or declared joint identifiers. Never dedicate a type, union variant, field or string literal to a specific action, body or part.

Reuse the same rig types for [generated figures](registries.md) and other bodies.

If a law needed for the picture requires more rig data, add a value any body can supply, such as a mass, limit or site.

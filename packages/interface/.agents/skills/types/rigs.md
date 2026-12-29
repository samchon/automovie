# Motion and rig types

Limit motion, rig and compilation result types to these elements.

- Joint hierarchies with limits and masses
- Frames, paths, time and dependencies
- Constraints with priorities and tolerances
- Contacts and attachments with start and end times

Express actions, bodies and body parts as values such as parameters, paths or declared joint identifiers. Never dedicate a type, union variant, field or string literal to a specific action, body or part. A list of names forces downstream packages to branch on them.

Reuse the same rig types for [generated figures](registries.md) and other bodies.

If a law needed for the picture requires more rig data, add a value any body can supply, such as a mass, limit or site.

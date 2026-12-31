# Reproduce random draws

Key each declared draw by seed, stream and ordered stable identifiers. Include the repetition index when each repetition draws anew.

Use the [declared draw identity](../../../../interface/.agents/skills/domains/identity.md) supplied by the caller. Never derive it from traversal order. Preserve other draws when reordering independent declarations or skipping an output.

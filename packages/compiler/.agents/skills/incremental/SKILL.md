---
name: incremental
description: Returns query results with their findings, binds prepared readers and keeps results across edits.
---

# Incremental queries

To change a pass that compiles a staging, read [Passes of a staging](staging.md).

- Report a fault of a derived value as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections) on the [authored node](../../../../interface/.agents/skills/domains/SKILL.md#identity) it came from.
- A reader retained across an edit keeps its original meaning, also after eviction. A new request observes the accepted edit.
- Track the choices that determined which values were read, such as membership, order and ties. Adding a nearer support can invalidate the chosen one even when the old one stays fixed.
- Keep the earlier change revision of a result that is recomputed [equal](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

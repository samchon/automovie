---
name: incremental
description: Returns query results with their findings, binds prepared readers and keeps results across edits.
---

# Incremental queries

- Give the value that can still be drawn beside the findings, also when the query fails. Report a fault of a derived value as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections) on the [authored node](../../../../interface/.agents/skills/domains/SKILL.md#identity) it came from.
- A reader retained across an edit keeps its original meaning, also after eviction. A new request observes the accepted edit.
- Track the choices that determined which values were read, such as membership, order and ties. Adding a nearer support can invalidate the chosen one even when the old one stays fixed.
- When a recomputed result equals the stored one, keep its earlier change revision, so consumers keep what they derived under [change an input](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

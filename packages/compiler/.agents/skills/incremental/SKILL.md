---
name: incremental
description: Returns query results with their findings, binds prepared readers and keeps results across edits.
---

# Incremental queries

- Report a fault of a derived value as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections) on the [authored node](../../../../interface/.agents/skills/domains/SKILL.md#identity) it came from.
- Isolate sessions and snapshots strictly: a reader retained across an edit keeps its original meaning even after eviction, while a new request observes the accepted edit and never reuses a stale store entry.
- [Lend](../../../../../.agents/skills/optimization/reuse.md#decide) a snapshot's frozen rows through its reader. Keep the rows alive until the last reader releases them, even if the session closes.
- Defer input and archive digests until a store lookup or archive integrity check requires them, and conserve archive bytes verbatim across store and restore.
- Track every choice that determined which values were read, such as membership, order and ties. Adding a nearer support can invalidate the chosen one even when the old one stays fixed.
- Keep the earlier change revision when a recomputed result and its findings match [exactly](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

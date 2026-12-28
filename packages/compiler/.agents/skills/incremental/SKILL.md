---
name: incremental
description: Returns query results with their findings, binds prepared readers and keeps results across edits.
---

# Incremental queries

For staging passes and cross-staging state, also read [Passes of a staging](staging.md).

- Report a derived value's fault as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections) on its source [authored node](../../../../interface/.agents/skills/domains/SKILL.md#identity).
- Propagate upstream errors, warnings, causes and locations when one query answers through another, and emit a storage warning whenever damaged or refused stored bytes or rows are discarded.
- Isolate sessions and snapshots. A retained reader keeps its original meaning across edits and eviction. A new request sees accepted edits and never reuses a stale store entry.
- When a refused edit retains an earlier accepted declaration, mark every answer reading it with the admission error so a live session never disagrees silently with a fresh session.
- [Lend](../../../../../.agents/skills/optimization/reuse.md#decide) a snapshot's frozen rows through its reader. Keep the rows alive until the last reader releases them, even if the session closes.
- Defer input and archive digests until a store lookup or archive integrity check needs them. Preserve archive bytes verbatim through storage and restoration.
- Keep structural rig identity separate from optional drawing measurements so appearance-only edits do not invalidate non-drawing queries or break staging continuation.
- Track every choice that determined which values were read, including misses, membership, order and ties. Adding a nearer support can invalidate the chosen one even when the old one stays fixed.
- Keep the earlier change revision when a recomputed result and its findings match [exactly](../../../../../.agents/skills/optimization/reuse.md#change-an-input).

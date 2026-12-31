# Snapshot readers

Isolate sessions, snapshots, pins and shared stores.

- Apply accepted edits to new live requests. Never return stale store entries.
- Resolve requests through a pin against its original snapshot until release, bundle change or session close.
- Bind each prepared reader to its original revision. Preserve its answers across edits, eviction and session close until the reader closes.
- [Lend frozen rows](../../../../../.agents/skills/optimization/reuse.md#decide) to readers until the last reader releases them, even after session close.

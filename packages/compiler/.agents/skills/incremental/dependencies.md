# Dependencies across edits

- Track the choices behind each read, including misses, membership, order and ties. Account for newly added candidates that can change the selection.
- After recomputation, replace the old dependencies with the new ones even if the answer is unchanged.
- Keep the earlier change revision when the recomputed result and ordered findings [match exactly](../../../../../.agents/skills/optimization/reuse.md#change-an-input).
- Separate structural rig identity from optional drawing measurements so appearance-only edits preserve non-drawing queries and staging continuation.
- Keep query results bit-identical across session history and object key order.
- Keep ephemeral per-round diffs out of persistent query records.

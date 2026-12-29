# Reuse across edits

When [testing reuse](../../../../../.agents/skills/optimization/reuse.md#test), compare results and ordered findings with a fresh session.

- For a refused edit, replay the same accepted state and rejection in the fresh session.
- Retain the old reader through eviction and session close. Require its original answer throughout.
- Supply a missing reference and require the old finding to expire.
- Switch to a source yielding the same answer. Change each source separately and repeat the request after each edit. Require recomputation only after the new source changes.
- For a local edit, use old and new dependencies to identify [affected pieces](../incremental/staging.md). Bound the number of pieces reaching each solver, checker and report pass.

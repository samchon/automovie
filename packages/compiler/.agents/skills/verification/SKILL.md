---
name: verification
description: Checks loading, dependency tracking, isolation and measured operation counts through public requests.
---

# Compiler verification

Test [reuse](../../../../../.agents/skills/optimization/reuse.md#test) and [count work](../../../../../.agents/skills/optimization/measurement.md) through the public SDK and with queries independent of motion and model libraries.

- Import the package alone and require zero family registrations. On first use, require registration and preparation only for families serving the request or its checks.
- Distinguish requested, executed and reused queries. Vary an independent input to expose unrelated work.
- Require zero digest reads until a store lookup or integrity check needs them. Verify archive bytes survive a round trip unchanged.
- For a local edit, use old and new dependencies to identify [affected pieces](../incremental/staging.md) and bound how many pieces reach each solver, checker and report pass.
- Compare results and ordered findings with a fresh session. For a refused edit, replay the same accepted state and rejection. Keep the old reader through eviction and session close and require its original answer throughout.
- Make a missing reference available and require the old finding to expire. Switch to a source yielding the same answer and verify that later edits follow the new source.
- Narrow a requested interval and require the overlap to agree on values, events and boundary ownership.
- Count registrations, query starts and bytes read and copied at each stage.

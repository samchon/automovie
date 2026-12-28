---
name: verification
description: Checks loading, dependency tracking, isolation and measured operation counts through public requests.
---

# Compiler verification

Use queries independent of motion and model libraries. Prove planning, dependency tracking, lazy registration, deferred digests, absence of stale reuse and exact archive bytes with permanent [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) and [reuse tests](../../../../../.agents/skills/optimization/reuse.md#test), under [measurement rules](../../../../../.agents/skills/optimization/measurement.md#judge-the-change).

- Import the package alone and require that no family registers a query. Request one family and require zero registration or preparation for unselected families and methods on the first call, then vary the request so skipped work executes when required.
- For a public request, distinguish requested queries, executed queries and reused answers, and include an independent input to expose unrelated work.
- For a local edit, use old and new dependencies to identify [affected pieces](../incremental/staging.md) and bound how many pieces reach each solver, checker and report pass.
- Compare the edited answer with a fresh session's answer for the same inputs, including after a refused edit. Keep the old reader through eviction and session close and require its original answer throughout.
- Make a missing reference available and require the old finding to expire. Switch to a source yielding the same answer and verify that later edits follow the new source.
- Narrow a requested interval and require the overlap to agree on values, events and boundary ownership.
- Count cold preparation, first read, repeated reads, local edits, bytes read and copied, and retained or peak entries separately, with a control that fails on the unoptimized path. Run no local wall-clock benchmark or timing; report any unverified time gain as not proven.

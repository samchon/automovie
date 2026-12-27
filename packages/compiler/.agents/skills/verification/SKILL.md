---
name: verification
description: Checks loading, dependency tracking and cost through public requests.
---

# Compiler verification

Use queries independent of motion and model libraries. Apply [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) and [reuse tests](../../../../../.agents/skills/optimization/reuse.md#test) to verify dependency tracking, lazy registration, deferred digests, absence of stale reuse and exact archive bytes. Use deterministic read and execution counts for these checks, never wall-clock timers.

- Import the package alone and require that no family registers a query. Then request a model or a motion and require that unrequested families, such as film, do no work.
- For a public request, distinguish requested queries, executed queries and reused answers. Include an independent input to expose unrelated work.
- For a local edit, use the old and new dependencies to identify the [affected pieces](../incremental/staging.md). Check which pieces reach each solver and checker and how often.
- Compare the edited answer with a fresh session's answer for the same inputs. Keep the old reader through eviction and session close. Require its original answer throughout.
- Make a missing reference available and require the old finding to expire.
- Switch to a source that yields the same answer. Verify that later edits follow the new source.
- Where a request takes an interval, narrow it and require the overlap to agree on values, events and boundary ownership.
- Measure import, first request, repeat and edit as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).

---
name: verification
description: Checks loading, dependency tracking and cost through public requests.
---

# Compiler verification

Prove dependency tracking, lazy registration, deferred digesting, zero stale reuse and archive byte conservation through deterministic read and execution counts under [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) and [reuse tests](../../../../../.agents/skills/optimization/reuse.md#test), using queries independent of any motion or model library and never wall-clock timers.

- Import the package alone and require that no family registers a query. Then request a model or a motion and require that unrequested families, such as film, do no work.
- Through a public request, distinguish the queries requested, the ones executed and the answers reused. Include an independent input that would expose work outside the request.
- For a local edit, use the old and new dependencies to identify the [affected pieces](../incremental/staging.md). Check which pieces reach each solver and checker and how often.
- After an edit, compare the answer with that of a fresh session for the same inputs. Keep the old reader through eviction and session close and require its original answer throughout.
- Make a missing reference available and require the old finding to expire.
- Let a different source yield the same answer and require later edits to follow the new source.
- Where a request takes an interval, narrow it and require the overlap to agree on values, events and boundary ownership.
- Measure import, first request, repeat and edit as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).

---
name: verification
description: Checks loading, dependency tracking and cost through public requests.
---

# Compiler verification

Prove each dependency and reuse rule with queries whose inputs, outputs and execution counts are known independently of any motion or model library, under the [reuse tests](../../../../../.agents/skills/optimization/reuse.md#test).

- Import the package alone and require that no family registers a query. Then request a model or a motion and require that unrequested families, such as film, do no work.
- After an edit, compare the answer with that of a fresh session for the same inputs.
- Make a missing reference available and require the old finding to expire.
- Let a different source yield the same answer and require later edits to follow the new source.
- Where a request takes an interval, narrow it and require the overlap to agree on values, events and boundary ownership.
- Measure import, first request, repeat and edit as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).

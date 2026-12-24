---
name: verification
description: Checks compiler results, dependency tracking and cost through public requests.
---

# Compiler verification

Prove each dependency and reuse rule with [unit tests at its owner](../../../../../.agents/skills/development/testing/unit.md#work-count-guards). Use queries whose inputs, outputs and execution counts are known independently of any motion or model library.

## Loading

Import the package alone and require that no family registers a query or initializes a domain table. Then request a model or a motion and require that unrequested families, such as film, neither register queries nor execute work.

## Edits

Run the [reuse tests](../../../../../.agents/skills/optimization/reuse.md#test) on each stored result. Compare a request after an edit with a fresh request for the same inputs.

| Change | What must hold |
| --- | --- |
| A missing reference becomes available | The old refusal expires even if no previously resolved object changed. |
| A different source yields the same answer | Later edits follow the new source. Equal geometry alone cannot justify reusing a finding. |
| An edit or an eviction while a reader is held | The held reader and a new one meet the [reader rule](../design/SKILL.md#bind-a-reader). |
| A request narrows its interval | The overlap agrees on values, events and boundary ownership under the same obligations. |

## Cost

Measure import cost separately from first-request, repeat and edit costs under [measurement](../../../../../.agents/skills/optimization/measurement.md).

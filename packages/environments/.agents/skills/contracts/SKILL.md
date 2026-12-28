---
name: contracts
description: Tests the promises of place primitives and templates and records their verdicts.
---

# Environment contracts

A primitive keeps the clauses of [Primitives](primitives.md), and a template those of [Templates](templates.md).

## Write a test case

Test the promised use through the public SDK on the smallest place that exercises it.

- Fill the place with plain parts written in the test. Include two that share no size, inner name or shape.
- Derive each expected distance, area, count or route by hand, from a closed form or from an invariant. Never copy a declared value or an earlier output.
- Compare numbers within the tolerance that the case states, and findings in their order with the path they name.
- Include a wrong declaration that the test must reject, such as a coordinate in place of the promised relation.
- For an impossible request, check the nearest result beside the finding that names its cause.

## State the verdict

In this repository, give each public function a statement below `predicate/` with one `##` section for each clause of its page. Trace the source through its helpers and cite the test and what it measured. End a section with `- satisfied: true` only when the whole clause holds. Otherwise name the broken or unproven part, its location and the repair, and end with `- satisfied: false`.

Repair the source, never the wording. The evidence check finds a missing or false statement but not a `true` that the source contradicts. Recheck the statement after changing anything the function reaches.

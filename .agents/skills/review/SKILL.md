---
name: review
description: Reviews AutoMovie changes, including self-reviews.
---

# Review

## Review rules

Review in complete rounds. Read the whole declared scope in the current checkout each round, features considered done included, and trace it through its consumers, tests and generated output. For a change to documents or skills only, review only its diff.

- Judge a change to a calculation, its exact parity and its deterministic [work-count guards](../development/testing/unit.md#work-count-guards) under [measurement](../optimization/measurement.md#judge-the-change). Reject any calculation that neither the picture nor a check needs, and reject wall-clock timing tests, raised timeouts or weakened tolerances.
- Check package layering, public entry-point imports, single-export files, generality and determinism under [conventions](../development/convention.md) and [implementation](../development/implementation.md).
- Trace each derived value through helpers to the operation that decides it, and judge that operation by what the `AGENTS.md` and skills of its package let it compute.
- For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes. Discard unsupported preferences.

Fix defects already present within the scope too, and report defects outside it. Fix each round's findings under the [workflow](../development/workflow.md#rounds) until a round finds no defect. Give each reviewer the decisions settled in earlier rounds.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report the final round's open findings, every check that could not run and every claim not yet proven on a real host.

## Individual self-review

Review one pushed commit's diff as the declared scope.

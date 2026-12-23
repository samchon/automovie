---
name: review
description: Reviews AutoMovie changes, including self-reviews.
---

# Review

## Review rules

Review in complete rounds. Read the declared scope as a whole in the current checkout each round. Review every feature in it, including those already considered done. Trace the scope through consumers, tests, generated output, CI and supported platforms. For a change to documents or skills only, review only its diff.

Judge a change to a calculation under [measurement](../optimization/measurement.md#judge-the-change).

Review primitives, templates, models, environments and the engine under [compiler ownership](../project/SKILL.md#compiler-ownership). Trace a derived value through helpers to the operation that decides it.

Fix defects introduced, worsened or already present within the scope. Report defects outside it.

For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes. Discard unsupported preferences.

Check declared behavior and limits against the code and its sources. Fix each round's findings under the [workflow](../development/workflow.md#rounds) until a round finds no defect. Give each reviewer the decisions settled in earlier rounds.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report:

- the final round and any open findings;
- every check that could not run;
- every claim fixed in code but not yet proven on a real host.

## Individual self-review

Review one pushed commit's diff under the review rules, with the diff as the declared scope.

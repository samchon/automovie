---
name: review
description: Runs automovie's self-review of a change.
---

# Review

## Review rules

Read the declared scope as a whole in the current checkout each round. Review every feature in it, including those already considered done. Trace the scope through consumers, tests, generated output, CI and supported platforms. For a change to documents or skills only, review only its diff.

Judge a change by the laws it must satisfy and its measured cost, never by identity with the output it replaces.

For primitives, templates, models and environments, check both the declared intent and the compiled result under [compiler ownership](../project/SKILL.md#compiler-ownership). Trace a derived value through helpers to the operation that decides it.

Fix defects introduced, worsened or already present within the scope. Report defects outside it.

For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes. Discard unsupported preferences.

Review the implementation, its callers and its tests in complete rounds. Check declared behavior and limits against the code and its sources. Fix each round's findings by cause until a round finds no defect. Give each reviewer the decisions settled in earlier rounds.

When findings recur, check the design and simplify or revert it.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report:

- the final round and any unresolved findings;
- every check that could not run;
- every claim fixed in code but not yet proven on a real host.

## Individual self-review

In an issue campaign, review one pushed commit's diff.

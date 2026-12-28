---
name: review
description: Reviews AutoMovie changes, including self-reviews.
---

# Review

## Review rules

Each round, read the entire declared scope in the current checkout, including completed features. Trace consumers, tests and generated output. For document- or skill-only changes, review only the diff.

- Judge calculations, exact parity and deterministic [work-count guards](../development/testing/unit.md#work-count-guards) under [measurement](../optimization/measurement.md#judge-the-change). Reject calculations serving neither picture nor check, wall-clock timing tests, raised timeouts and weakened tolerances.
- Check package layering, public entry-point imports, single-export files, generality and determinism under [conventions](../development/convention.md) and [implementation](../development/implementation.md).
- Trace derived values through helpers to the deciding operation. Check what its package's `AGENTS.md` and skills allow it to compute. Reject physical acceptance verdicts or widened penetration allowances driven by display or GPU rounding or by mesh-vs-solid draw excess.
- For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes. Discard unsupported preferences.

Include pre-existing defects in scope. Report those outside it. Fix findings under the [workflow](../development/workflow.md#rounds) until a round finds none. Give reviewers the decisions settled in prior rounds.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report the final round's open findings, every check that could not run and every claim not yet proven on a real host.

## Individual self-review

Review one pushed commit's diff as the declared scope.

---
name: review
description: Reviews AutoMovie changes, including self-reviews.
---

# Review

## Review rules

For document- or skill-only changes, review only the diff. Otherwise, read the entire declared scope in the current checkout each round, including completed features. Trace consumers, tests and generated output.

- Trace [demand](../optimization/work.md#demand) and [judge each optimization](../optimization/measurement.md#judge-the-change). Reject unjustified tolerances.
- Check package layering, public entry-point imports, single-export files, generality and determinism under [conventions](../development/convention.md) and [implementation](../development/implementation.md).
- Trace derived values through helpers to the deciding operation. Check what its package's `AGENTS.md` and skills allow it to compute.
- Reject physical acceptance decisions or increases in allowed penetration based on display rounding, GPU rounding or how far the drawn mesh extends beyond the solid.
- For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes. Discard unsupported preferences.

Include pre-existing defects within scope and report defects outside it. Fix in-scope findings under the [workflow](../development/workflow.md#rounds) until a round finds none. Give reviewers the decisions settled in prior rounds.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report the final round's open findings, every check that could not run and every claim not yet proven on a real host.

## Individual self-review

Review one pushed commit's diff as the declared scope.

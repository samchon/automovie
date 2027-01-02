---
name: review
description: Reviews AutoMovie changes, including self-reviews.
---

# Review

## Review rules

For document- or skill-only edits, limit the writing review to the diff. Require independent verification of any package compliance claim against the implementation and its proof, even when only a Markdown status changed.

For other changes, read the entire declared scope in the current checkout each round, including completed features. Trace consumers, tests and generated output.

- For covered operations, check every required clause, consumer fix and final proof under [evidence](../../../config/.agents/skills/tooling/evidence.md).
- For independent review, require a non-author reviewer to trace each clause through the full public call path and inspect assertions and run results firsthand.
- Trace [demand](../optimization/work.md#demand) and [judge each optimization](../optimization/measurement.md#judge-the-change), rejecting unjustified tolerances and checking any threshold correction against the [independent expectation](../development/testing/unit.md#expectations).
- Check package layering, public entry-point imports, single-export files, generality and determinism under [conventions](../development/convention.md) and [implementation](../development/implementation.md).
- Trace derived values through helpers to the deciding operation and check what its package's `AGENTS.md` and skills allow it to compute.
- Review [animation](../optimization/work.md#animation) through the ordinary public callers. Reject hidden physical work, including work triggered by an audit, export or replay. Check arbitrary seeks and view the complete movement at delivery speed.
- Reject contact decisions or increases in allowed penetration based on display rounding, GPU rounding or how far the drawn mesh extends beyond the solid.
- For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes and discard unsupported preferences.

Include pre-existing defects within scope and report defects outside it. Share decisions from prior rounds only as permitted by the reviewer's brief at each stage.

For inspection only, report findings and missing proof without editing the work or its records.

When repairs are in scope, collect the whole round's findings before fixing in-scope defects by cause under the [workflow](../development/workflow.md#rounds), repeating until a round finds none.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report the final round's open findings, every check that could not run and every claim not yet proven on a real host.

## Individual self-review

Review one pushed commit's diff as the declared scope.

---
name: review
description: Reviews AutoMovie changes, including self-reviews.
---

# Review

## Review rules

For document- or skill-only edits, limit the writing review to the diff. Require independent verification of any package compliance claim against the implementation and its proof, even when only a Markdown status changed.

For other changes, read the entire declared scope in the current checkout each round, including completed features. Trace consumers, tests and generated output.

- Identify the [required clauses and proof](../../../config/.agents/skills/tooling/evidence.md) before reviewing a covered operation. For independent review, require a reviewer who did not author the work to trace each requirement through the full public call path and inspect assertions and run results firsthand.
- For unmet behavior, require a production fix through every affected consumer. Reject a record update alone. Accept contract work only when every answer truthfully records `- satisfied: true` and the [final checks](../../../config/.agents/skills/tooling/evidence.md#proof-revision), including the evidence workflow, pass.
- Trace [demand](../optimization/work.md#demand) and [judge each optimization](../optimization/measurement.md#judge-the-change). Reject unjustified tolerances and check any threshold correction against the [independent expectation](../development/testing/unit.md#expectations).
- Check package layering, public entry-point imports, single-export files, generality and determinism under [conventions](../development/convention.md) and [implementation](../development/implementation.md).
- Trace derived values through helpers to the deciding operation. Check what its package's `AGENTS.md` and skills allow it to compute.
- Reject physical acceptance decisions or increases in allowed penetration based on display rounding, GPU rounding or how far the drawn mesh extends beyond the solid.
- For a finding based on the [writing rules](../prompting/documentation.md), name the misreading it causes. Discard unsupported preferences.

Include pre-existing defects within scope and report defects outside it. Share decisions from prior rounds only as permitted by the [reviewer's brief](../multi-agent/every-role.md#briefs) at each stage.

For inspection only, report findings and missing proof without editing the work or its records. When repairs are in scope, collect the whole round's findings before fixing in-scope defects by cause under the [workflow](../development/workflow.md#rounds). Repeat until a round finds none.

## Overall self-review

Review the base-to-head diff and uncommitted work. Report the final round's open findings, every check that could not run and every claim not yet proven on a real host.

## Individual self-review

Review one pushed commit's diff as the declared scope.

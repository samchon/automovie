---
name: supervision
description: Audits and supervises work inside packages/human for parameterization, geometry ownership and visual quality.
---

# Supervision

When supervising or auditing `packages/human`, apply these checks alongside the duties for your role, [supervisor](../../../../../.agents/skills/multi-agent/supervisor.md) or [auditor](../../../../../.agents/skills/multi-agent/auditor.md).

## Audit checks

At each audit of a `packages/human` change, check these invariants on the actual diff, tests and captures:

- Parameterization and specimen isolation
  - Generation logic holds no single-specimen constant. [Parameterization and formulas](../construction/SKILL.md#parameterization-and-formulas)
  - Committed tests keep F1 out. [Automated tests](../verification/SKILL.md#automated-tests)
- Formula soundness and maturity
  - Every added or changed formula expresses a coherent scientific, mathematical, anatomical or algorithmic model rather than ad-hoc specimen offsets.
  - Check that each coefficient has its measurement record under [formula maturity](../research/SKILL.md#formula-maturity).
- Geometry ownership and structure
  - Trace every joint and frame used in fitting, motion and skin binding to the shared skeleton. Check that joins, seams and folds were corrected at their owner under [connections](../construction/connections.md).
  - Connection edits remain isolated from wider regional parameterization under [changing a connection](../construction/SKILL.md#changing-a-connection), and trials were removed under [removing failed trials](../research/SKILL.md#removing-failed-trials).
- Visual verification and neighbours
  - Open the owner's matched captures of the checked revision yourself and verify every changed region and its unaffected neighbours. [Visual debugging and capture](../verification/SKILL.md#visual-debugging-and-capture)
  - Check topology diagnostics, clearances and whole-figure consistency for unintended side effects.
- Cost and packaging
  - Verify compiler preparation lifetimes and [work per sample](../../../../../.agents/skills/optimization/work.md#stage). Return any generation or capture stage whose runtime grows unexpectedly or approaches its timeout budget to its owner to stop and [profile](../verification/SKILL.md#profile-skin-preparation).
  - Confirm that the change keeps the package's exports, published files and local assets as its code rules require.

## Correcting Human geometry

Run each visual correction round under [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md) and each repair under [repair](../../../../../.agents/skills/development/repair.md). Group coupled boundary and neighbouring-surface defects by a shared fault in curve order, tangent plane, sidedness or orientation.

When an edit triggers a new admission refusal or pushes a defect into a neighbouring region, the [round rule](../../../../../.agents/skills/development/workflow.md#rounds) returns its cause to research. Reopen the anatomy, parameterization and geometry ownership across the full failure set. Capture the complete visual verification set once on the combined candidate and judge from one coherent set of diagnostics.

## Delivery verification

Before accepting a pushed `packages/human` revision, confirm affected unit suites pass, every [CI workflow](../../../../../.agents/skills/development/testing/running.md#ci) the change affects passes on that exact revision, and matched captures on that exact revision pass visual inspection for both changed regions and their neighbours.

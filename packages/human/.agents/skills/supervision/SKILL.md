---
name: supervision
description: Lists the checks that supervised or audited work inside packages/human must pass for parameterization, geometry ownership and visual quality.
---

# Supervision

When supervising or auditing `packages/human`, use these checks with the duties of your role. A [supervisor](../../../../../.agents/skills/multi-agent/supervisor.md) assigns them to the agents it briefs and acts on their reports. An [auditor](../../../../../.agents/skills/multi-agent/auditor.md) applies them in its audits.

## Audit checks

Check each `packages/human` change on its actual diff, tests and captures:

- Parameterization and specimen isolation
  - Generation logic holds no single-specimen constant under [parameterization and formulas](../construction/SKILL.md#parameterization-and-formulas).
  - Committed tests keep F1 out under [automated tests](../verification/SKILL.md#automated-tests).
- Formula soundness
  - Every added or changed formula expresses a coherent scientific, mathematical, anatomical or algorithmic model rather than specimen offsets.
  - Each coefficient has its basis recorded under [provenance](../research/SKILL.md#principled-formulas-and-provenance).
- Geometry ownership and structure
  - Every joint and frame used in fitting, motion and skin binding traces to the shared skeleton. Joins, seams and folds were corrected at their owner under [connections](../construction/connections.md).
  - Connection edits stay isolated from wider regional parameterization under [changing a connection](../construction/connections.md#change-a-connection), and trials were removed under [removing failed trials](../research/SKILL.md#removing-failed-trials).
- Visual verification and neighbours
  - The checking agent opens the owner's matched captures of the checked revision and verifies every changed region and its unaffected neighbours under [visual debugging and capture](../verification/SKILL.md#visual-debugging-and-capture).
  - Topology diagnostics, clearances and whole-figure consistency show no unintended side effects.
- Cost and packaging
  - Compiler preparation lifetimes and [work per sample](../../../../../.agents/skills/optimization/work.md#stage) hold. A generation or capture stage whose measured runtime exceeds its previous measurement at fixed detail and accuracy returns to its owner to [profile](../verification/SKILL.md#profile-skin-preparation).
  - The change keeps the package's exports, published files and local assets as its code rules require.
- Delivery
  - A pushed revision is accepted only when its affected unit suites, every [CI workflow](../../../../../.agents/skills/development/testing/running.md#ci) the change affects and matched captures of both changed regions and their neighbours pass on that exact revision.

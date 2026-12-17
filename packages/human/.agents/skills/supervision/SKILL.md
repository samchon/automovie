---
name: supervision
description: Audits and supervises work inside packages/human for parameterization, geometry ownership and visual quality.
---

# Supervision

When supervising or auditing `packages/human`, apply these checks alongside the duties for your role, [supervisor](../../../../../.agents/skills/multi-agent/supervisor.md) or [auditor](../../../../../.agents/skills/multi-agent/auditor.md).

## Audit checks

At each audit, check these invariants on the actual diff, tests and captures:

- Parameterization and specimen isolation
  - Realistic human generation logic embeds no F1-specific or single-specimen constants; specimen numbers live only in injectable parameter presets and provenance comments. [Parameterization and formulas](../construction/SKILL.md#parameterization-and-formulas)
  - `test/` and `packages/*/src/**/*.test.ts` contain no F1-specific constants, fixtures, presets, logic or references; unit tests verify only universal geometric, mathematical or anatomical invariants. [Automated tests](../verification/SKILL.md#automated-tests)
- Formula soundness and maturity
  - Every added or changed formula expresses a coherent scientific, mathematical, anatomical or algorithmic model rather than ad-hoc specimen offsets.
  - Code comments record the basis (`Source`, `Derived`, `Own`, `ESTIMATE`) and flag immature single-specimen approximations. [Formula maturity](../research/SKILL.md#formula-maturity)
- Geometry ownership and structure
  - Defects at joins, seams and folds are fixed at the owning source curve, frame map or shared core operator rather than masked in blend bands or downstream offsets.
  - Connection edits remain isolated from wider regional parameterization under [changing a connection](../construction/SKILL.md#changing-a-connection), and no superseded trial path or dead fallback stays in scope.
- Visual verification and neighbours
  - Open matched captures (`pnpm capture`) on the checked revision yourself and verify clay, curve-overlay and close views of every changed region and its unaffected neighbours. [Visual debugging and capture](../verification/SKILL.md#visual-debugging-and-capture)
  - Check topology diagnostics, clearances and whole-figure consistency for unintended side effects.
- Cost and packaging
  - Verify retained preparation lifetimes and [pose by time](../../../../motions/.agents/skills/optimization/SKILL.md#prepare-by-input) compliance; stop and [profile](../verification/SKILL.md#profile-skin-preparation) any generation or capture stage whose runtime grows unexpectedly or approaches its timeout budget.
  - Verify `src/index.ts` exports and `package.json` `files` exclude `src/executable`, `src/internal/test` and `.agents`, and confirm no local reference assets or capture images enter commits.

## Correcting by cause

Run each visual correction round under [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md). Preserve the failing inputs, revision, cameras and diagnostics, and trace every reached refusal branch before editing. Group coupled boundary and neighbouring-surface symptoms by root cause in curve order, tangent plane, sidedness or orientation.

If an edit triggers a new admission refusal or pushes a defect into a neighbouring region, stop tuning parameters and reopen the anatomy, parameterization and geometry ownership across the full failure set. Capture the complete visual verification set once on the combined candidate and judge from one coherent set of diagnostics.

## Delivery verification

Before accepting a pushed `packages/human` checkpoint, confirm affected unit suites pass, exact-head type checks (`pnpm test:types:watch` or CI `build` and `test-build`) succeed, and matched captures on that exact revision pass visual inspection for both changed regions and their neighbours. Verify exact-head CI before changing [pull request](../../../../../.agents/skills/pull-request/SKILL.md) readiness.

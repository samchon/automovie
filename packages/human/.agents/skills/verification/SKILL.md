---
name: verification
description: Verifies universal anatomical invariants in unit tests and realistic skin through visual capture.
---

# Verification

This skill adds anatomical test and skin inspection rules for `packages/human` to [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md).

## Automated tests

Use synthetic or analytic inputs for [unit tests](../../../../../.agents/skills/development/testing/unit.md). Keep F1 and all specimen-specific fixtures, helpers and references out of tests, including E2E and visual snapshots.

Test general builders beside their implementations. Check continuity, monotonicity, clearance, frame maps, inverse round trips and refusals. Require bilateral symmetry only under symmetric inputs.

Test shared geometry operators with their owner. Verify the rigid polygon figure and realistic skin against the same joint table. A polygon-only request must leave detailed skin preparation unused. Inspect realistic skin in the viewer and tracked capture tools.

Run affected suites with `pnpm --filter @automovie/human test <path>`. For skeleton, placement or contact changes, include the affected motion suites.

## Compare construction stages

Measure the same anatomical sections on the original curves, assembled surface, bound neutral and posed mesh. Locate the first stage that changes the detail. At each delivered resolution, check unused vertices, winding, boundary incidence and self-intersections on the complete assembly. Report the vertex and archive budgets separately for each resolution.

## Verify independence

Generate and edit an independent person with the reference presets unavailable. Inspect both the public import graph and the packed source, declarations and compiled files. Check the provenance of measurements in generically named tables and comments. As a negative control, exclude a file that the public entry imports through an intermediate module. Require the package check to report that broken import.

## Visual debugging and capture

Use [inspection commands](../../../docs/inspection.md#commands) from the Human package. Open clay, curve overlays (`--marks "curve/*"`) and close views of the part, its neighbours and the assembled figure for realistic skin (`pnpm capture` / `pnpm inspect`), and verify the rigid polygon figure separately with `pnpm capture:polygon` or `pnpm inspect:polygon` (`--marks "bone,bone/tip,joint,polygon/pivot-error" --xray 1`).

Locate defects using anatomical readings and capture diagnostics. Record revision, subject, camera and the evidence for each [correction](../../../../../.agents/skills/visual-debugging/correction-rounds.md).

Compare before and after captures from matched cameras, lighting and pose. Capture neutral separately when a change affects a joint or placement.

For intermediate iterations, capture only the affected regions and unaffected neighbouring controls with `--at` selectors. Run the full affected pose or expression matrix before marking a change ready for merge.

## Profile skin preparation

Set `$env:AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE = "1"` before a capture or inspection to profile construction, realization and skin preparation. To profile one part, set `AUTOMOVIE_HUMAN_REALIZATION_PROFILE` or `AUTOMOVIE_HUMAN_SKIN_PROFILE` instead.

Read the `construction.profile`, `realization.profile` and `skin.profile` phases of `human.skin.stage` on standard error. Only the host's preparation child reports them. Check that the [cache line](../../../docs/inspection.md#reusing-a-prepared-skin) reads `prepared: host`. A reused archive gives no measurement of preparation cost.

Measure construction, realization, binding, posing, archive size and cold-versus-restored load costs separately under [measurement](../../../../../.agents/skills/optimization/measurement.md) with detail and accuracy held fixed, and pair structural optimizations with [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards).

## Choose a replacement

Inspect [form](../../../../../.agents/skills/3d-modeling/inspection.md), anatomy, fold flow, clearance and shared boundaries. Treat exemplar differences as diagnostic evidence.

Require a stronger basis and visible improvement without regression in adjacent regions. For equivalent results, prefer fewer control curves and conic lofts on star-shaped sections. [Anatomical consistency](../../../docs/testing/consistency.md)

## Shared connections

Before full-figure captures, inspect curves, transverse derivatives, clearances and compiler findings on both sides of the [connection](../construction/SKILL.md#connections).

Compare matched views at nominal inputs and at perturbations near each boundary of the supported range.

## Sources and capture hygiene

Use explicitly licensed public references (such as pinned HM08) and record asset revision, frame, pose and scale. [Public reference](../../../docs/testing/consistency.md#public-reference).

Keep inspection logic in tracked package tools (`src/executable/capture/`, `src/executable/`). Keep restricted exemplar data, reference assets and capture outputs local and out of commits.

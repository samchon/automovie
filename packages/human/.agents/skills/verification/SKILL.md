---
name: verification
description: Verifies universal anatomical invariants in unit tests and realistic skin through visual capture.
---

# Verification

This skill adds anatomical test and skin inspection rules for `packages/human` to [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md).

## Automated tests

Use synthetic or analytic bodies and inputs for [unit tests](../../../../../.agents/skills/development/testing/unit.md) and E2E tests.

Check continuity, monotonicity, clearance, frame maps, inverse round trips and refusals. Require bilateral symmetry only under symmetric inputs.

Verify the polygon man and realistic skin against the same joint table. A polygon-only request must leave realistic skin preparation unused.

For body, skeleton, placement or contact changes, also run the affected motion compiler and declaration suites under the [local run rules](../../../../../.agents/skills/development/testing/running.md#local-runs).

## Compare construction stages

Measure the same anatomical sections on the sketch profiles, lofted parts, combined surface, bound neutral and posed mesh. Locate the first stage that changes the detail. At each delivered resolution, check unused vertices, winding, boundary incidence and self-intersections on the complete assembly. Report the vertex and archive budgets separately for each resolution.

## Verify independence

Generate and edit a person from body parameters alone. Inspect both the public import graph and the packed source, declarations and compiled files. Check that every table the builders read holds for every person and records its [basis](../research/SKILL.md#principled-formulas-and-provenance). As a negative control, exclude a file that the public entry imports through an intermediate module. Require the package check to report that broken import.

## Visual debugging and capture

With the package's `inspect` and `capture` scripts, open clay, curve overlays and close views of the part, its neighbours and the assembled figure for realistic skin. Verify the polygon man separately with `inspect:polygon` and `capture:polygon`.

Locate defects using anatomical readings and capture diagnostics, and correct them in [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md). Group coupled defects at a join and on its neighbouring surfaces by a shared fault in a profile, path, blend or orientation. When a round returns a cause to research, reopen the anatomy, parameterization and geometry ownership across the full failure set.

Compare before and after captures in [matched cells](../../../../../.agents/skills/visual-debugging/comparison.md#matched-cells). Capture neutral separately when a change affects a joint or placement.

For intermediate iterations, capture only the affected regions and unaffected neighbouring controls with `--at` selectors. Run the full affected pose or expression matrix before marking a change ready for merge.

Record the public reference's asset revision, frame, pose and scale with each comparison.

Keep inspection logic in tracked package tools under `src/executable/`.

## Shared connections

Before full-figure captures, inspect profiles, blends, clearances and compiler findings on both sides of the [connection](../construction/connections.md).

Compare matched views at nominal inputs and at perturbations near each boundary of the supported range.

## Profile skin preparation

Set the environment variable `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` to `1` before a capture or inspection to profile construction, realization and skin preparation. To profile one part, set `AUTOMOVIE_HUMAN_REALIZATION_PROFILE` or `AUTOMOVIE_HUMAN_SKIN_PROFILE` instead.

Read the `construction.profile`, `realization.profile` and `skin.profile` phases of `human.skin.stage` on standard error. Only the host's preparation child reports them. Check that the page's last stage of `human.skin` for the shape reads `prepared: host`. A reused archive gives no measurement of preparation cost.

Measure construction, realization, binding, posing, archive size and cold-versus-restored load costs separately under [measurement](../../../../../.agents/skills/optimization/measurement.md) with detail and accuracy held fixed, and pair structural optimizations with [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards).

## Choose a replacement

Inspect [form](../../../../../packages/cli/scaffold/instructions/.agents/skills/3d-modeling/inspection.md), anatomy, fold flow, clearance and joins. Treat differences from a public reference as diagnostic evidence.

A relation that replaces [hardcoded](../construction/SKILL.md#parameterization-and-formulas) values must keep the accepted form of the reference body in matched views. Require of any other replacement a measured, visible improvement without regression in adjacent regions. For equivalent results, prefer fewer profiles and points.

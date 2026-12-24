---
name: verification
description: Verifies universal anatomical invariants in unit tests and realistic skin through visual capture.
---

# Verification

## Automated tests

Use synthetic or analytic bodies and inputs for unit and E2E tests.

Check continuity, monotonicity, clearance, frame maps, inverse round trips and findings. Require bilateral symmetry only under symmetric inputs.

Verify the polygon man and realistic skin against the same joint table. A polygon-only request must leave realistic skin preparation unused.

For body, skeleton, placement or contact changes, also run the affected motion compiler and declaration suites under the [local run rules](../../../../../.agents/skills/development/testing/SKILL.md#local-runs).

## Compare construction stages

Measure the same anatomical sections on the sketch profiles, lofted parts, combined surface, bound neutral and posed mesh. Locate the first stage that changes the detail. At each delivered resolution, check unused vertices, winding, boundary incidence and self-intersections on the complete assembly. Report the vertex count and archive size of each resolution. When the cause stays open, draw the same skin with half the cell size, then each part alone, then without the suspected term of a law.

## Verify independence

Generate and edit a person from body parameters alone. Inspect both the public import graph and the packed source, declarations and compiled files. Check that every table the builders read holds for every person and records its [basis](../research/SKILL.md#principled-formulas-and-provenance). As a negative control, exclude a file that the public entry imports through an intermediate module. Require the package check to report that broken import.

## Visual debugging and capture

Under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md), open clay, curve overlays and close views of the part, its neighbours and the assembled figure for realistic skin. Verify the polygon man separately.

Locate defects using anatomical readings and capture diagnostics, and correct them in [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md). Group coupled defects at a join and on its neighbouring surfaces by a shared fault in a profile, path, blend or orientation. When a round returns a cause to research, reopen the anatomy, parameterization and geometry ownership across the full failure set.

Compare before and after captures in [matched cells](../../../../../.agents/skills/visual-debugging/comparison.md#matched-cells). Capture neutral separately when a change affects a joint or placement.

For intermediate iterations, capture only the affected regions and unaffected neighbouring controls with `--at` selectors. Run the full affected pose or expression matrix before marking a change ready for merge.

Record the public reference's asset revision, frame, pose and scale with each comparison.

## Shared connections

Before full-figure captures, inspect profiles, blends, clearances and compiler findings on both sides of the [connection](../construction/connections.md).

Compare matched views at nominal inputs and at perturbations near each boundary of the supported range.

## Profile skin preparation

Set the environment variable `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` to `1` before a capture or inspection to profile construction, realization and skin preparation. Only the host's preparation child reports the phases, on standard error. Check that the page's last stage of `human.skin` for the shape reads `prepared: host`, because a reused archive gives no measurement of preparation cost.

Measure construction, realization, binding, posing, archive size and cold-versus-restored load costs separately under [measurement](../../../../../.agents/skills/optimization/measurement.md) with detail and accuracy held fixed, and pair structural optimizations with [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards).

## Accept a change

Accept a pushed revision only when its affected unit suites, every [CI workflow](../../../../../.agents/skills/development/testing/SKILL.md#ci) the change affects and matched captures of the changed regions and their neighbours pass on that exact revision. The accepting agent opens those captures itself. It checks on the actual diff that:

- each added or changed dimension, equation and coefficient follows from [body parameters](../construction/SKILL.md#parameterization-and-formulas) and has its [basis](../research/SKILL.md#principled-formulas-and-provenance) recorded;
- every joint and frame traces to the shared skeleton, and [no value or branch of the rig](../construction/rig.md#joint-frames) serves one motion;
- a changed [connection](../construction/connections.md#change-a-connection) left its wider region alone, and [failed trials](../research/SKILL.md#removing-failed-trials) are gone;
- no stage takes longer than before at fixed detail and accuracy.

## Choose a replacement

Inspect [form](../../../../../packages/cli/scaffold/instructions/.agents/skills/3d-modeling/inspection.md), anatomy, fold flow, clearance and joins. Treat differences from a public reference as diagnostic evidence.

A relation that replaces [hardcoded](../construction/SKILL.md#parameterization-and-formulas) values must keep the accepted form of the reference body in matched views. Require of any other replacement a measured, visible improvement without regression in adjacent regions. For equivalent results, prefer fewer profiles and points.

---
name: verification
description: Verifies universal anatomical invariants in unit tests and realistic skin through visual capture.
---

# Verification

This skill adds anatomical test and skin inspection rules for `packages/human` to [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md).

## Automated tests

Keep F1-specific constants, fixtures, presets, helper logic and references out of `test/` and every `packages/*/src/**/*.test.ts` suite. F1 is an experimental visual-debugging specimen and must not appear in automated tests.

Write unit tests beside general builders (`packages/human/src/**/*.test.ts` and `packages/core/src/**/*.test.ts`) to check universal mathematical, geometric and anatomical invariants: bilateral symmetry, continuity, monotonicity, clearance bounds, coordinate-frame maps, inverse round trips, domain refusals and polygon-man checks using synthetic or closed-form inputs independent of any single specimen. [Unit tests](../../../../../.agents/skills/development/testing/unit.md).

Add no automated unit or integration tests that assert realistic skin geometry against specimen fixtures or captured images. Keep realistic skin shape verification in the viewer and tracked capture tools, shared core operator tests in `core` and polygon-man checks with their own owners.

Run affected unit suites with `pnpm test <path>` from `packages/human` or `pnpm --filter @automovie/human test <path>` from the root. Verify canonical skeleton, placement or contact changes in affected `packages/motions/src` unit suites.

## Visual debugging and capture

Verify realistic skin changes directly through `pnpm inspect` and `pnpm capture` (`src/executable/subjects.ts`). Open matched clay, curve-overlay (`--marks "curve/*"`) and close views of each changed part, its neighbours and the assembled figure yourself. Locate visible defects with anatomical-site readings and capture diagnostics, and record revision, subject, camera and reason for each decision. [Inspecting a form](../../../../../.agents/skills/3d-modeling/inspection.md) · [Correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md) · [Inspection commands](../../../docs/inspection.md#commands).

Compare before and after captures from matched cameras, lighting and pose. Capture neutral separately when a change affects a joint or placement.

During intermediate iterations, capture only the affected regions and matched regression controls with `--at` selectors instead of running a full pose or expression matrix. Run the full affected matrix for milestone and final candidates.

Judge the shape by anatomy, silhouette, surface continuity, fold flow, clearances and shared boundaries; differences from an exemplar are diagnostic only. Adopt a replacement law only when it has a clearer scientific or geometric basis and visibly improves the target region without degrading its neighbours. Between equivalent replacements, prefer conic lofts where star-shaped sections hold and fewer control curves. [Anatomical consistency](../../../docs/testing/consistency.md).

## Shared connections

Inspect boundary curves, transverse derivatives, clearances and core admission diagnostics on both sides of a changed connection before running full-figure captures. For a parameterized connection, verify both nominal inputs and boundary perturbations across the affected parameter range through matched views of the connection and its neighbours. [Connections](../construction/SKILL.md#connections).

## Sources and capture hygiene

Use explicitly licensed public references (such as pinned HM08) and record asset revision, frame, pose and scale. [Public reference](../../../docs/testing/consistency.md#public-reference).

Keep inspection logic in tracked package tools (`src/capture/`, `src/executable/`). Keep restricted exemplar data, reference assets and capture outputs local and out of commits.

---
name: verification
description: Tests the laws and the skin of the figure, measures its cost and decides whether a change is accepted.
---

# Verification

## Automated tests

- Test public operations across builds, sexes, ages and proportions. Vary shape and size for operations independent of the person. Test unpublished capture and preparation tools through their module exports.
- Use synthetic or analytic inputs for [unit tests](../../../../../.agents/skills/development/testing/unit.md#what-to-test). Require bilateral symmetry only under symmetric inputs.
- Change each authored measure and check its effect on the intended part, also on one side alone. On a shared mesh, require regions independent of the edit to stay unchanged, both on the opposite side and away from the edit.
- Verify bounded, single-pass preparation with [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards). Verify that polygon-only requests skip skin preparation.
- For body, skeleton, placement or contact changes, include the affected motion compiler and declaration cases in [local runs](../../../../../.agents/skills/development/testing/running.md#local-runs) and their suites in CI.
- The `capture` and `inspect` scripts and their variants skip type checks. Follow [type checking](../../../../../.agents/skills/development/testing/running.md#type-checking) before trusting a changed tool's output.

## Assembled skin

Check the complete person alongside the [pictures](../inspection/SKILL.md#views) at each delivered resolution.

- Verify zero open boundary edges, consistent outward winding and no self-intersections on the assembled skin.
- Check the [openings and contacts](../construction/regions.md#check-the-assembled-form) on the final skin. Trace each rim before sealing and measure the result after sealing.
- Compare the drawn features and attachments with the request. Check for missing, duplicated or displaced parts even when the skin is closed.
- Compare the drawn skin with the collision solids and contact sites at the same landmarks on different builds.

## Cost

For construction, realization and skin preparation, follow the [profiling limits](../../../../../.agents/skills/optimization/measurement.md#find-the-cause). When profiling is authorized, set `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` to `1`. Only the host's preparation child reports phases on standard error. Require `prepared: host` at the page's last `human.skin` stage. A reused archive measures no preparation.

## Accept a change

Accept a pushed revision only when its affected suites, [CI workflows](../../../../../.agents/skills/development/testing/running.md#ci), [assembled skin checks](#assembled-skin) and [matched views](../inspection/SKILL.md) pass on that exact revision. Open the pictures yourself. Reconcile every construction and appearance finding with the person drawn. A reported omission still fails a required feature.

Check the actual diff for all three conditions.

- Each dimension, equation and coefficient follows from [body parameters](../construction/parameters.md) and has a recorded [basis](../research/SKILL.md#basis).
- Unrelated regions are unchanged and failed trials are gone.
- Compare work by stage at fixed detail and accuracy. Reject any stage slowdown [confirmed beyond run-to-run variation](../../../../../.agents/skills/optimization/measurement.md#judge-the-change). Report unmeasured timings as unverified.

A law that replaces hardcoded values must preserve the accepted features of the reference person. For an optimization alone, preserve the accepted form under the [comparison rules](../../../../../.agents/skills/development/testing/unit.md#expectations). Any other change to the form needs a measured, visible improvement without regression elsewhere.

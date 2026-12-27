---
name: verification
description: Tests the laws and the skin of the figure, measures its cost and decides whether a change is accepted.
---

# Verification

## Automated tests

- Change each authored measure and require the drawn skin to follow it, also on one side alone. On a shared mesh, require regions independent of the edit to stay unchanged, both on the opposite side and away from the edit.
- Use synthetic or analytic bodies, and require bilateral symmetry only under symmetric inputs.
- Assert closed-manifold invariants on assembled skin: zero open boundary edges, consistent outward winding and no self-intersections.
- Compare the drawn skin with the collision solids and contact sites at the same landmarks, for people of different builds.
- Guard bounded-scope, single-pass preparation with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) rather than wall-clock timers, including confirming that a polygon-only request skips skin preparation.
- For body, skeleton, placement or contact changes, also run the affected motion compiler and declaration suites under the [local run rules](../../../../../.agents/skills/development/testing/running.md#local-runs).
- The `capture` and `inspect` scripts and their variants skip the type check, so check a changed tool under [type checking](../../../../../.agents/skills/development/testing/running.md#type-checking) before trusting its output.

## Cost

Profile construction, realization and skin preparation with the environment variable `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` set to `1`. Only the host's preparation child reports the phases, on standard error. The page's last stage of `human.skin` must read `prepared: host`, because a reused archive measures no preparation.

## Accept a change

Accept a pushed revision only when its affected unit suites, [CI workflows](../../../../../.agents/skills/development/testing/running.md#ci) and matched [captures](../inspection/SKILL.md#views) of the changed regions and their neighbors pass on that exact revision. The accepting agent opens those captures itself, and checks on the actual diff that:

- each dimension, equation and coefficient follows from [body parameters](../construction/parameters.md) and has its [basis](../research/SKILL.md#basis) recorded;
- unrelated regions are unchanged and failed trials are gone;
- no stage takes longer than before at fixed detail and accuracy, judged by [matched measurements and run variation](../../../../../.agents/skills/optimization/measurement.md#judge-the-change).

A law that replaces hardcoded values must keep the accepted form of the reference body in matched views. Any other replacement needs a measured, visible improvement without regression beside it.

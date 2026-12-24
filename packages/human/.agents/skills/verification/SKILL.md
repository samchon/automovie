---
name: verification
description: Verifies anatomical invariants in unit tests and realistic skin through visual capture.
---

# Verification

## Automated tests

Use synthetic or analytic bodies. Require bilateral symmetry only under symmetric inputs. Verify the polygon man and realistic skin against the same joint table, and require that a polygon-only request leaves skin preparation unused.

For body, skeleton, placement or contact changes, also run the affected motion compiler and declaration suites under the [local run rules](../../../../../.agents/skills/development/testing/running.md#local-runs).

The `capture`, `capture:polygon`, `inspect` and `inspect:polygon` scripts skip the type check, so check a changed tool under [type checking](../../../../../.agents/skills/development/testing/running.md#type-checking) before trusting its output.

## Capture

Under [visual debugging](../../../../../.agents/skills/visual-debugging/SKILL.md), inspect the part, its neighbours, both sides of each changed connection and the assembled figure, at nominal inputs and near each boundary of the supported range. Capture only the affected regions with `--at` selectors in between, and the full affected pose or expression matrix before merge.

To locate a defect, measure the same sections on the profiles, lofted parts, combined surface, bound neutral and posed mesh, and find the first stage that changes them. At each delivered resolution, check the assembled skin for unused vertices, reversed winding, open edges and self-intersections. When the cause stays open, draw the same skin with half the cell size, then each part alone, then without the suspected term of a law.

## Cost

Profile construction, realization and skin preparation with the environment variable `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` set to `1`. Only the host's preparation child reports the phases, on standard error. The page's last stage of `human.skin` must read `prepared: host`, because a reused archive measures no preparation. Report the vertex count and archive size of each resolution.

## Accept a change

Accept a pushed revision only when its affected unit suites, every [CI workflow](../../../../../.agents/skills/development/testing/running.md#ci) the change affects and matched captures of the changed regions and their neighbours pass on that exact revision. The accepting agent opens those captures itself. It checks on the actual diff that:

- each dimension, equation and coefficient follows from [body parameters](../construction/parameters.md) and has its [basis](../research/SKILL.md#basis) recorded;
- [no value or branch of the rig](../construction/rig.md#joint-frames) serves one motion;
- unrelated regions are unchanged and failed trials are gone;
- no stage takes longer than before at fixed detail and accuracy.

A relation that replaces hardcoded values must keep the accepted form of the reference body in matched views. Any other replacement needs a measured, visible improvement without regression beside it. For equivalent results, prefer fewer profiles and points.

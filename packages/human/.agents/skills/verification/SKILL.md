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

Inspect and correct the figure in [correction rounds](../../../../../.agents/skills/visual-debugging/correction-rounds.md), and judge every form and pose by human anatomy.

When the work covers the whole figure, draw it from the front, the back and both sides. Then draw close up the eyes, nose, mouth, ears, hands, feet, joints and skin folds, each from every side that shows it. Include the nostrils and the soles from below.

When the work covers a part, inspect that part, its neighbours, both sides of each changed connection and the assembled figure.

Capture at nominal inputs and near each boundary of the supported range, and the full affected pose or expression matrix before merge. At each delivered resolution, check the assembled skin for unused vertices, reversed winding, open edges and self-intersections.

To locate a defect, measure the same sections on the profiles, lofted parts, combined surface, bound neutral and posed mesh, and find the first stage that changes them. Then narrow its cause in three trials: the skin with half the cell size, the part drawn alone, and the law without the suspected term. For a trial, capture only the affected region with `--at` selectors.

## Cost

Profile construction, realization and skin preparation with the environment variable `AUTOMOVIE_HUMAN_CONSTRUCTION_PROFILE` set to `1`. Only the host's preparation child reports the phases, on standard error. The page's last stage of `human.skin` must read `prepared: host`, because a reused archive measures no preparation. Report the vertex count and archive size of each resolution.

## Accept a change

Accept a pushed revision only when its affected unit suites, every [CI workflow](../../../../../.agents/skills/development/testing/running.md#ci) the change affects and matched captures of the changed regions and their neighbours pass on that exact revision. The accepting agent opens those captures itself. It checks on the actual diff that:

- each dimension, equation and coefficient follows from [body parameters](../construction/parameters.md) and has its [basis](../research/SKILL.md#basis) recorded;
- [no value or branch of the rig](../construction/rig.md#joint-frames) serves one motion;
- unrelated regions are unchanged and failed trials are gone;
- no stage takes longer than before at fixed detail and accuracy.

A relation that replaces hardcoded values must keep the accepted form of the reference body in matched views. Any other replacement needs a measured, visible improvement without regression beside it. For equivalent results, prefer fewer profiles and points.

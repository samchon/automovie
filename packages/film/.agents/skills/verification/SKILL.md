---
name: verification
description: Verifies film clocks, optics, visibility, sound sync, take admission and measured cost independently.
---

# Film verification

Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected frame indices, rational sample times, cut boundaries, pinhole projections, crops and audio start offsets independently from closed forms.
- Exercise integer and fractional frame rates (including `24000/1001` and `30000/1001`), non-integer durations, shortened terminal intervals, exact endpoints and cuts falling between output frames.
- Verify visibility, occlusion, keypoint projection and camera clearance with positive and negative controls, including an occluder outside the selected cast and a camera move that clips only between sampled keys.
- Verify take admission, delivery plans and delivery assessments on both valid takes and refused ones, asserting that upstream motion or geometry refusals survive intact and that no silent fallback schedule replaces a rejected edit.

## Work counts and measured performance

- Pair every shot, visibility, inventory or schedule optimization with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) counting prepared shots, occlusion queries, audio plans and frame evaluations.
- Seek across cuts and rate changes under the same guards.
- Confirm that an edit to one shot or light leaves unaffected shots idle and that an unrequested delivery plan runs no assessment work.
- Measure preparation, per-frame evaluation, delivery planning and retained memory as separate [matched single-stage trials](../../../../../test/.agents/skills/benchmarks/SKILL.md).

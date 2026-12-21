---
name: verification
description: Verifies film clocks, optics, visibility, sound sync, take admission and measured cost independently.
---

# Film verification

Verify every film query, clock map, camera check, sound scheduler and delivery planner against independent mathematical oracles and measured performance, never by identity with an earlier output alone. Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for test structure and [measurement](../../../../../.agents/skills/optimization/measurement.md) for timing claims.

## Independent correctness

- Derive expected frame indices, rational sample times, cut boundaries, pinhole projections, crops and audio start offsets independently from closed forms.
- Exercise integer and fractional frame rates (including `24000/1001` and `30000/1001`), non-integer durations, shortened terminal intervals, exact endpoints and cuts falling between output frames.
- Verify visibility, occlusion, keypoint projection and camera clearance with positive and negative controls, including an occluder outside the selected cast and a camera move that clips only between sampled keys.
- Verify take admission, delivery plans and delivery assessments on both valid takes and refused ones, asserting that upstream motion or geometry refusals survive intact and that no silent fallback schedule replaces a rejected edit.
- Verify forward, reverse, repeated and shuffled seeks across cuts and rate changes against fresh cold reads at matching film instants and sides.

## Work counts and measured performance

- Pair every shot, visibility, inventory or schedule optimization with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) counting prepared shots, occlusion queries, audio plans and frame evaluations.
- Confirm that an edit to one shot or light leaves unaffected shots idle, that an unrequested delivery plan runs no assessment work and that time sampling runs zero re-preparation.
- Measure preparation, per-frame evaluation, delivery planning and retained memory separately on matched single-stage trials before keeping a cache or acceleration structure, reporting successes and refusals separately.

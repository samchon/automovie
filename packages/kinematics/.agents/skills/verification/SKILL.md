---
name: verification
description: Verifies kinematic laws, execution decisions, coordination and measured cost independently.
---

# Motion verification

Verify every kinematic solver, clock coordinator, path fitter and playback reader against independent movement laws and measured performance, never by identity with an earlier output or a single sample alone. Judge composed actions in the final composition: agreement on a sampled pose establishes neither continuity between samples nor the cost of producing them.

| Task | Read |
| --- | --- |
| Check selection, sharing and agreement between actors | [Execution plans](plans.md) |
| Compare preparation, first read and sustained sampling | [Motion cost](cost.md) |
| Check which results survive an edit | [Compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md) |

## Independent correctness

- Derive expected poses, velocities, accelerations, shared-clock instants, stability margins and retargeted trajectories independently from closed forms, chain-rule rates and posed geometry, without reusing the solver under test.
- Check joint limits, contact gap, slip, penetration, clearance intervals and ownership handoffs on the final composed pose and between stored samples, including on both sides of cuts and rate seams.
- Exercise boundary cases, infeasible targets, unsettled groups, intended misses and contrasting body proportions, verifying located refusals and preserved accepted revisions.
- Compare forward, reverse, repeated and shuffled seeks against fresh cold reads at matching film times and rates to prove order independence and zero sample-time solving.

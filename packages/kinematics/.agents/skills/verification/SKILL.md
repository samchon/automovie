---
name: verification
description: Verifies kinematic laws, execution decisions, coordination and measured cost independently.
---

# Motion verification

Follow [unit tests](../../../../../.agents/skills/development/testing/unit.md) for expectations. Judge composed actions in the final composition: agreement on a sampled pose establishes neither continuity between samples nor the cost of producing them.

| Task | Read |
| --- | --- |
| Check selection, sharing and agreement between actors | [Execution plans](plans.md) |
| Compare preparation, first read and sustained sampling | [Motion cost](cost.md) |
| Check which results survive an edit | [Compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md) |

## Independent correctness

- Derive expected poses, velocities, accelerations, shared-clock instants, stability margins and retargeted trajectories independently from closed forms, chain-rule rates and posed geometry, without reusing the solver under test.
- Check joint limits, contact gap, slip, penetration, clearance intervals and ownership handoffs on the final composed pose and between stored samples, including on both sides of cuts and rate seams.
- Exercise boundary cases, infeasible targets, undecided groups, intended misses and contrasting body proportions. Require located refusals and preserved accepted revisions.

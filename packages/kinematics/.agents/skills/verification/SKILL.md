---
name: verification
description: Verifies compiled motion, execution decisions, coordination and measured cost independently.
---

# Kinematic verification

Agreement on a sampled pose establishes neither continuity between samples nor the cost of producing them.

| Task | Read |
| --- | --- |
| Check selection, sharing and agreement between actors | [Execution plans](plans.md) |
| Compare preparation, first read and sustained sampling | [Motion cost](cost.md) |
| Check which results survive an edit | [Compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md) |

## Independent correctness

- Record declarations, bindings, seeds, ordered state reads, requested channels and times, events and outputs.
- Derive expected poses, velocities, accelerations, shared-clock instants, stability margins and retargeted trajectories under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations), from chain-rule rates and posed geometry.
- Check joint limits, contact gap, slip, penetration, clearance intervals and ownership handoffs on the final composed pose and between stored samples, including on both sides of cuts and rate seams.
- Compare values, rates, contact intervals, event order, warnings, refusal order and usable prefixes separately.
- Exercise boundary cases, infeasible targets, undecided groups and intended misses. Require located refusals and preserved accepted revisions.
- Compile declarations written after the code, on rigs with contrasting proportions and joint hierarchies, such as a biped, a quadruped and a machine.
- Exercise a branch whose execution would fail but is never selected.

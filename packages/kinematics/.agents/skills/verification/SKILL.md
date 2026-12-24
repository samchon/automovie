---
name: verification
description: Verifies compiled motion, execution decisions, coordination and measured cost independently.
---

# Kinematic verification

Agreement on a sampled pose establishes neither continuity between samples nor the cost of producing them.

Check which results survive an edit under [compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md).

## Independent correctness

- Record declarations, bindings, seeds, ordered state reads, requested channels and times, events and outputs.
- Derive expected poses, velocities, accelerations, shared-clock instants, stability margins and retargeted trajectories under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations), from chain-rule rates and posed geometry.
- Check joint limits, contact gap, slip, penetration, clearance intervals and ownership handoffs on the final composed pose and between stored samples, including on both sides of cuts and rate seams.
- Compare values, rates, contact intervals, event order, findings and their order separately.
- Exercise boundary cases, infeasible targets, undecided groups and intended misses. Require the nearest motion with located findings, and preserved accepted revisions.
- Compile declarations written after the code.
- Exercise a branch whose execution would fail but is never selected.

## Execution plans

- Change one declaration and trace the affected definitions, operands, binding stages, demand and effect order through compiler events. A shared definition must preserve the distinct calls that use it.
- Trace execution order by source occurrence, iteration, revision and attempt. Distinguish a skipped search from a reused result, and count each publication separately.
- When placement order is a scheduling choice, permute it and compare the agreed clocks. Force a failed retry and verify that every role still reads the previous agreement.

## Cost

Measure cold preparation, incremental edit cost, first read, sustained sampling and retained memory separately on [matched single-stage trials](../../../../../test/.agents/skills/benchmarks/SKILL.md), at the actual caller and through every requested actor. Time all visible actors against the frame time left after rendering and other consumers.

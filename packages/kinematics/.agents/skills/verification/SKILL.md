---
name: verification
description: Verifies compiled motion, execution order and measured cost independently.
---

# Kinematic verification

Derive expected values under [expectations](../../../../../.agents/skills/development/testing/unit.md#expectations), and check which results survive an edit under [compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md).

- Compile declarations written after the code, with infeasible targets, intended misses and a branch whose execution would fail but is never selected.
- Check joint limits, contact gap, slip, penetration, clearance and ownership handoffs on the final composed pose, between stored samples and on both sides of each cut.
- Compare values, rates, contact intervals, events and findings separately, each in its order.
- When counting work, tell a reused result from a skipped search.
- Where placement order is a scheduling choice, permute it and compare the agreed clocks. Force a failed retry and require every role to read the previous agreement.
- Measure cold preparation, edits, first read, sustained sampling and retained memory as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md). Sample all visible actors together and compare the time with what rendering leaves of a frame.

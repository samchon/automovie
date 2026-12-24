---
name: verification
description: Verifies compiled motion, execution order and measured cost independently.
---

# Kinematic verification

- Compile declarations written after the code, with infeasible targets, intended misses and a branch whose execution would fail but is never selected.
- Check joint limits, contact gap, slip, penetration, clearance and ownership handoffs on the final composed pose, between stored samples and on both sides of each cut.
- When counting work, tell a reused result from a skipped search.
- Permute a placement order that is a scheduling choice and compare the agreed clocks. Force a failed retry and require every role to read the previous agreement.
- Check which results survive an edit under [compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md).
- Measure cold preparation, edits, first read, sustained sampling and retained memory as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md). Sample all visible actors together and compare the time with what rendering leaves of a frame.

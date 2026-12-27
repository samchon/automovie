---
name: verification
description: Verifies compiled motion, execution order and measured cost independently.
---

# Kinematic verification

- Compile declarations written after the code, with infeasible targets, intended misses and a choice whose untaken group is impossible.
- Check joint limits, contact gap, slip, penetration, clearance and ownership handoffs on the final composed pose, on the drawn frames and on both sides of each cut.
- Verify optimization work, call and probe counts with deterministic [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards). Never use wall-clock timers for these checks. Distinguish reuse from a skipped search.
- Reorder the bodies and statements of a meeting and compare each moment's time in seconds.
- Check which results survive an edit under [compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md).
- Measure cold preparation, edits, first read, sustained sampling and retained memory as separate [matched trials](../../../../../test/.agents/skills/benchmarks/SKILL.md). Sample all visible actors together and compare the time with what rendering leaves of a frame.

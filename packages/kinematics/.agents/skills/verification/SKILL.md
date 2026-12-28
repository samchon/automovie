---
name: verification
description: Verifies compiled motion, execution order, edit reuse and measured operation counts independently.
---

# Kinematic verification

- Compile declarations written after the code, with infeasible targets, intended misses and a choice whose untaken group is impossible.
- Check joint limits, contact gap, slip, penetration, clearance and ownership handoffs on the final composed pose, on the drawn frames and on both sides of each cut.
- Reorder the bodies and statements of a meeting and compare each moment's time in seconds.
- Check which results survive an edit under [compiler verification](../../../../compiler/.agents/skills/verification/SKILL.md).
- Prove planning, coupling, edit reuse and playback cost with permanent [work-count guards](../../../../../.agents/skills/development/testing/unit.md#work-count-guards) under [measurement rules](../../../../../.agents/skills/optimization/measurement.md#judge-the-change): count solver starts, simulation starts, pose evaluations, root isolations, coupled component sizes, affected pieces after a local edit and retained entries separately, and distinguish reuse from a skipped search.
- On prepared playback readers, sample late, forward, backward, repeated, shuffled and cut-side instants and require zero preparation, solving, searching or integration. Include a control that fails on the unoptimized path, run no local wall-clock timing or benchmark, and report any unverified time gain as not proven.

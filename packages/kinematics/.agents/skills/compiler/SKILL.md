---
name: compiler
description: Compiles motion declarations for any rig, from binding and scheduling to reuse after an edit.
---

# Motion compiler

To test a pass for generality, add an operation or bind a declaration, read [Declarations](declarations.md).

## Track the reads

- After an edit or correction, play only the [affected pieces](../../../../../.agents/skills/optimization/reuse.md#change-an-input) of changed bodies and their dependents, including links through holders, supports and partners. Keep the other curves.
- [Share a pose](../../../../../.agents/skills/optimization/work.md#demand) across probes of the same body and motion at the same second and side of a cut. Include the carrier, corrections and requested rates in that decision.
- A [valid miss](../../../../interface/.agents/skills/findings/SKILL.md#verdicts) skips the reads that only a hit needs.

## Agree on a clock

- Project each shared instant once from its owning clock, and use `[start, end)` for adjacent spans with one-sided values at a cut. Frame rounding or an epsilon can transfer control to the wrong action.
- Select intervals in film seconds before mapping to local time. A rounded inverse can fall on either side of a cut. Keep partitions independent of unrelated horizon ends so changing the window preserves shared intervals.
- Assign seconds to all staging moments in one plan. First meet all bounds, including path and rig limits. Then minimize deviations from preferred times. Make remaining durations as short as limits allow. Distinguish unmeasured duration from zero.
- If bounds conflict, minimize the miss on one bound and play the rest. Name every conflicting statement and limit and report the missing seconds.

## Join moving actions

- Start from the displayed state at the cut, never from a pose at rest, and carry its rates, active supports and held objects.
- Preserve constraints first, then ease out residual offsets with continuous value and velocity, componentwise on a moving cut. Projecting angular velocity onto the offset axis loses transverse motion.
- When an action is cut short, drop each of its events at or after the cut.

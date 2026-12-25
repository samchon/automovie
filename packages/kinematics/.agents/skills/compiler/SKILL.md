---
name: compiler
description: Compiles motion declarations for any rig, from binding and scheduling to reuse after an edit.
---

# Motion compiler

To test a pass for generality, add an operation or bind a declaration, read [Declarations](declarations.md).

## Track the reads

- After an edit or a correction, play again only the bodies that changed, what hangs on them and the changed interval, up to the keys on both sides of it. Keep the other curves.
- A [valid miss](../../../../interface/.agents/skills/findings/SKILL.md#verdicts) skips the reads that only a hit needs.

## Agree on a clock

- Project each shared instant once from its owning clock, and use `[start, end)` for adjacent spans with one-sided values at a cut. Frame rounding or an epsilon can transfer control to the wrong action.
- Select an interval in film seconds before mapping it to local ones, because a rounded inverse can fall on either side of the cut. Keep span partitions independent of unrelated horizon ends so narrowing or extending a window preserves shared intervals.
- Give all moments of a staging their seconds in one plan. Meet the bounds first, including those added by paths and rig limits, then come nearest to what is preferred, then make the rest as short as limits allow. Keep an unmeasured movement distinct from one that needs no time.
- Where bounds contradict each other, miss one by as little as possible, play the rest and name every statement and limit of the conflict with the missing seconds.

## Join moving actions

- Start from the displayed state at the cut, never from a pose at rest, and carry its rates, active supports and held objects.
- Preserve constraints first, then ease out residual offsets with continuous value and velocity, componentwise on a moving cut. Projecting angular velocity onto the offset axis loses transverse motion.
- When an action is cut short, drop each of its events at or after the cut.

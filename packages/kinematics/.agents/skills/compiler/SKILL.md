---
name: compiler
description: Compiles motion declarations for any rig, from binding and scheduling to reuse after an edit.
---

# Motion compiler

## Test a pass for generality

Every combination the authoring types allow compiles, unless it needs a physical law that is missing. Test each pass, constant and table you add or change:

- Rename the action, the bodies and their joints in a declaration and its rigs. Only the names in the result may change.
- Trace each number to a declared value, the rig, a cited law or a [pose tolerance](../solving/tolerances.md). A number with none of these origins is [hardcoded](../../../../../.agents/skills/development/implementation.md#design).

## Add an operation

1. Look for a combination of existing operations that declares the outcome. If a feasible combination is missed, correct the pass that misses it, for every combination it wrongly misses, and add no operation.
2. Name a missing operation after the outcome it declares, never after the action that first needs it. Declare its types under [the type test](../../../../interface/.agents/skills/types/SKILL.md#test-a-type).
3. Express it in the terms the existing passes read. Extend a pass only for what those terms cannot carry.

## Bind a declaration

Validate the structure of every branch without running templates or reading live inputs, also in a branch that is never selected. Mend a structural error by the least change: take the nearest value of a range, or leave out the field and then the statement that holds the fault. Compile the rest and report every error as a [finding](../../../../interface/.agents/skills/findings/SKILL.md#corrections).

Leave out the edge that closes a recursive call or an unsolved dependency cycle, and show the closed path. Reusing a completed definition is legal. Settle mutually dependent poses inside one query.

Record each input as fixed at preparation, fixed within a segment or live at use, and carry the stage through arithmetic and nested calls. Report a live value that feeds a fixed argument at the offending binding.

## Order the work

- Bind each read to the preceding write for its entity, channel, frame, interval and side. A later replacement cannot erase a write observed in between.
- Record the keys on both sides of a window and the ancestors of its joints among its reads, because a changed key outside can change a sample inside.
- Count entry states, contacts, cuts, subscribed events and mandatory checks among the demands on a movement. A trimmed movement can still supply a successor's entry.
- A [valid miss](../../../../interface/.agents/skills/findings/SKILL.md#verdicts) skips the reads that only a hit needs. An action fails with another only through a declared hard dependency.
- Keep planned events distinct from performed ones, and dispatch none when seeking a pose.
- Bind a trial to its occurrence, entry, placement and clock, and keep its changes private until accepted. Reuse a curve only after its motion passes the current checks. A matching duration proves nothing about its path.

## Agree on a clock

Project each shared instant once from its owning clock, and use `[start, end)` for adjacent spans with one-sided values at a cut. Frame rounding or an epsilon can transfer control to the wrong action. Select an interval in film seconds before mapping it to local ones, because a rounded inverse can fall on either side of the cut.

Derive each role's feasible durations from its own entry and path before the group's clock, and never make them depend on the schedule they constrain. Intersect the whole feasible sets: the largest minimum of one role can lie in another role's gap. Keep a role that is not yet measured distinct from one that needs no time.

Publish one agreement to all roles. If none is feasible, publish the nearest and name which role misses it and by how much.

## Join moving actions

Start from the displayed state at the cut and carry its rates, active supports and held objects. Match cycles at corresponding support phases. Preserve constraints first, then decay residual offsets with continuous value and velocity, componentwise on a moving cut, because projecting angular velocity onto the offset axis loses transverse motion.

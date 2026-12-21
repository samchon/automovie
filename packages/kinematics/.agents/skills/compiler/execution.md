# Execution order

Count entry state, contacts, cuts, subscribed events and mandatory checks among the demands on a movement. A trimmed movement can still supply a successor's entry.

## Prepare by input

| Inputs available | Work to finish once |
| --- | --- |
| Definition | Compile dependencies and binding stages |
| Rig and geometry | Bind joint axes, reach limits and collision shapes |
| Entry, target and constraints | Solve decisive poses, fit the path and derive duration bounds |
| Duration bounds and timing relationships | Solve the shared clock and time each path |
| Timed tracks and a declared simulation interval | Integrate coupled bodies through physics. Publish the resulting exit state for the next occurrence. |
| Active interval | Select tracks and prepare invariant terms |
| Sample time | Evaluate requested channels and their dependencies from prepared tracks without a new solve, search or integration |

## Order reads and writes

- Bind each read to the preceding write for its entity, channel, frame, interval and side. A later replacement cannot erase a write observed in between. Additive and weighted writes consume prior state.
- Run a call that only an event requires without computing its return value. Resume the same invocation if a later consumer needs that value.
- Preserve overlapping writes and blend grouping. Keep evaluation order separate from publication order.

## Preserve outcomes

A [valid miss](../../../../interface/.agents/skills/findings/SKILL.md#verdicts) can skip the material read for a rebound. Scope a refusal under [refusal](../../../../../.agents/skills/project/SKILL.md#refusal). Recheck a shortened prefix against its own supports and clock.

Keep planned events distinct from performed ones. Dispatch no event when seeking a pose.

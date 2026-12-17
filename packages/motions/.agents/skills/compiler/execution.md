# Execution order

These rules govern the compiler.

Count entry state, contacts, cuts, subscribed events and mandatory checks among the demands on a movement. A trimmed movement can still supply a successor's entry.

## Prepare by input

| Inputs available | Work to finish once |
| --- | --- |
| Definition | Compile dependencies and binding stages |
| Rig and geometry | Bind joint axes, reach limits and collision shapes |
| Entry, target and schedule | Solve decisive poses and fit the path |
| Active interval | Select tracks and prepare invariant terms |
| Sample time | Evaluate requested channels and their dependencies |

## Order reads and writes

- Bind each read to the preceding write for its entity, channel, frame, interval and side. A later replacement cannot erase a write observed in between. Additive and weighted writes consume prior state.
- Run a call that only an event requires without computing its return value. Resume the same invocation if a later consumer needs that value.
- Preserve overlapping writes and blend grouping. Keep evaluation order separate from publication order.

## Preserve outcomes

Distinguish a valid miss from a refusal. A miss can skip the material read for a rebound. A refusal blocks success-dependent work but can leave a usable prefix and independent findings. Recheck the shortened prefix against its own supports and clock.

Keep planned events distinct from performed ones.

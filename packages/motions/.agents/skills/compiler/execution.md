# Execution order

Count entry state, contacts, cuts, subscribed events and mandatory checks among the demands on a movement. A trimmed movement can still supply a successor's entry.

## Order reads and writes

- Bind each read to the preceding write for its entity, channel, frame, interval and side. A later replacement cannot erase a write observed in between. Additive and weighted writes consume prior state.
- Run a call that only an event requires without computing its return value. Resume the same invocation if a later consumer needs that value.
- Preserve overlapping writes and blend grouping. Keep evaluation order separate from publication order.

## Preserve outcomes

Distinguish a valid miss from a refusal. A miss can skip the material read for a rebound. A refusal blocks success-dependent work but can leave a usable prefix and independent findings. Recheck the shortened prefix against its own supports and clock.

Keep planned events distinct from performed ones.

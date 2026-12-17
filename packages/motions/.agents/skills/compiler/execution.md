# Execution order

Trace requested outputs and required effects backward through calls. Include entry state, contacts, cuts, subscribed events and mandatory checks. A trimmed movement can still supply a successor's entry.

## Order reads and writes

1. Bind each read to the preceding write for its entity, channel, frame, interval and side. A later replacement cannot erase a write observed in between. Additive and weighted writes consume prior state.
2. Skip unused results and their exclusive arguments. An event can require a call without requiring its return value. Resume the same invocation if a later consumer needs that value.
3. Order producers before consumers with stable authored ties. Preserve overlapping writes, blend grouping, live reads and exceptions. Keep evaluation order separate from publication order.
4. Evaluate a required selector once. Activate only the chosen branch and its arguments. Keep fallible work behind its guard even when all operands are constant.

## Preserve outcomes

Distinguish a valid miss from a refusal. A miss can skip the material read for a rebound. A refusal blocks success-dependent work but can leave a usable prefix and independent findings. Recheck the shortened prefix against its own supports and clock.

Preserve the first cause, warning order and duplicates. Keep planned events distinct from performed ones. A throw stops evaluation at its original boundary.

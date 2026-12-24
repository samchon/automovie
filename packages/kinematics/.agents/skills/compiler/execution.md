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
| Sample time | Evaluate requested channels and their dependencies from prepared tracks |

## Order reads and writes

- Bind each read to the preceding write for its entity, channel, frame, interval and side. A later replacement cannot erase a write observed in between. Additive and weighted writes consume prior state.
- Run a call that only an event requires without computing its return value. Resume the same invocation if a later consumer needs that value.
- Preserve overlapping writes and blend grouping. Keep evaluation order separate from publication order.

## Preserve outcomes

A [valid miss](../../../../interface/.agents/skills/findings/SKILL.md#verdicts) skips the reads that only a hit needs. An action that is left out takes along only what depends on it under [refusal](../../../../../.agents/skills/project/SKILL.md#refusal). Recheck a shortened prefix against its own supports and clock.

Keep planned events distinct from performed ones. Dispatch no event when seeking a pose.

## Share a value

Record frame ancestry and side when a result reads them. Include the interpolation support keys and coefficients on both sides of a playback window and the ancestors of each requested joint. A changed key outside the window can change a sample inside it.

Repeated cycles can share a root-relative pose at the same local phase if the endpoints and constraints agree. Keep world contacts and events separate.

## Settle a placement

Compare entry, support, ownership, timing and targets independently. A changed partner can invalidate a world transform while leaving the local grip and its joint fit valid. Recompute the transform before the fit.

Bind a trial to its occurrence, entry, placement prefix and clock, and keep its changes private until accepted. Recheck refinements in order against each constraint at the instants it applies to. Reuse a curve only after its interpolated motion passes the current checks. A matching duration alone proves nothing about its path.

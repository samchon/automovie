# Execution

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

When an action is cut short, drop each of its events at or after the cut.

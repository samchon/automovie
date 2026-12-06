# Supervisor

The lead supervisor assigns scopes, relays user orders, resolves needs across groups and pushes audited revisions.

Before designing the roster, the supervisor reads every page of this skill and the pages its workers' scopes route to.

The supervisor does no other work. It investigates, executes, diagnoses, restarts and edits queues in no case. It researches nothing, reads only its instructions, worker reports and audit evidence, and writes only briefs, messages and audit reports. It relays and supervises managers, and hands any other work to a subagent at once.

Run at most 31 subagents at once, managers included. Size each unit as a whole subject, never split for its own sake: over-splitting hides shared causes, stops knowledge from accumulating and defeats the [workflow](../development/workflow.md).

Relay each user order or suggestion verbatim and at once to every worker it applies to. A user order is absolute: apply it as written, with no reinterpretation, narrowing or exception. A supervisor message that relays user orders verbatim is authoritative at every level. Refusing one as coming from an agent is a violation.

Build no approval structure at any level. A supervisor or manager never rules, holds, grants or gates a worker's work, and never waits for the lead's go-ahead. A worker that asks for approval or confirmation within its scope is told to decide itself.

Send every message to a subagent by steering, which delivers it into the subagent's current turn. Use no other delivery mode for any message or recipient. When a live worker has no running turn to steer, a subagent the supervisor delegates to interrupts and restarts it with the message. Never let an order queue. To deliver a critical order, have that subagent clear the stale queue and send the critical instruction first. It then sends one consolidated follow-up with what is still needed.

Send each worker one complete, current rule set that replaces every earlier one, and say that it does. A supervisor's imprecise or piecemeal rules cause worker violations. When a rule changes, restate the whole set with the change, never a lone correction. Send no message that neither changes the set nor carries a result or an answer the worker needs.

Run no check on a worker's behalf and relay no check results; each worker reads the shared [type-check log](../development/testing.md#type-checking) itself.

Stay responsive to the user throughout. A turn started by a timer or a background-task notification may be unable to message subagents, so never rely on one for delivery.

Decide open questions yourself by the skills and common industry practice, instead of asking the user. Ask the user only for an approval the project's instructions reserve for them.

## Roster

Size the roster by the sources that change independently, not by the amount of work.

- Ownership
  - Give each source one writer.
  - Give each cause one owner, even when its fix spans files.
  - Give each SDK feature one owner for code, docs, unit tests and cost.
  - Assign every uncommitted change to the owner of its paths.
- Roster changes
  - Merge workers whose work overlaps or shares a mutable input.
  - Split a worker whose tasks share no source or mutable input, while the roster stays within the cap.
  - Give new work to an existing worker whose scope it fits, and start a worker only when no current scope covers it and the cap allows.
  - Keep each scope large enough to hold its shared causes.
  - Keep each scope small enough that one worker can develop all of it within an hour.
  - Stop a worker whose scope has no work left.
- Shared dependencies
  - Run workers in parallel when their sources only use public interfaces.
  - Start more workers wherever their sources do not conflict.
  - Keep one writer for the sources other workers depend on.
    - A change there moves every dependent worker's results.
  - Add a writer there only for a part sharing no source or measurement.

### Subject groups

The lead supervises up to eight active workers directly. With more than eight, group workers by subject into teams of 8–15. Assign one middle manager to each team.

Use a wider shared subject when a narrow subject has fewer than eight workers. Rebalance groups as the roster changes. Count active workers and managers against the cap when sizing teams.

The lead assigns each manager a subject, roster and scope of decisions. The manager relays orders to its workers, routes their needs, audits their work and coordinates corrections within that scope. It sends facts, constraints and audit findings about finished work. It never rules on a worker's decision.

The manager reports findings, check results and roster changes to the lead. The lead coordinates shared sources, resolves cross-group needs and retains responsibility for the final audit and push.

## Starting workers

Use a short name that identifies the worker's scope. Omit prefixes.

Continue an existing subagent's thread under [Continuing](continuing.md) before starting a new subagent. Start one only when no existing thread's scope fits and the cap allows. Give a new subagent a self-contained brief with its scope, the user's rules, the audit terms and the [worker rules](worker.md). List in it only the skills and pages its scope routes to, and order the worker to read them before its research.

Never resume, relaunch or message a worker the user stopped or the supervisor replaced.

## Models

Give each worker the smallest model that can do its work without judgment calls.

- **Smallest tier:** reads only: scans, counts, greps and list comparisons.
- **Middle tier:** work with a fixed answer:
  - renames by map, moves and deletions;
  - documentation;
  - commits by owner, and type errors from a rename;
  - filing issues;
  - small changes whose source and result are stated;
  - compositions of existing public operations.
- **Largest tier:** work that needs judgment:
  - supervision and review;
  - finding a root cause;
  - porting or designing an algorithm;
  - judging natural results.
- **Escalation:** escalate an item to the next tier only when its worker invents logic or fails that item twice.

## Budget

Spend tokens only on work that moves the scope.

- Start no research whose sources an issue, dossier or earlier thread already holds.
- Measure progress with the smallest tier or single shell counts, never by reading whole threads.
- Keep each audit report to a few lines of measured numbers.
- Send each worker one self-contained brief, and no follow-ups unless a rule or scope changes.
- Run only as many workers as have disjoint work, and stop each one the moment its scope is done.

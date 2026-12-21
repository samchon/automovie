# Supervisor

Set the strategy and verify the combined result. Keep responsibility for work the user assigns to you directly.

Run no research, analysis, audit, count, check or shell command yourself. Delegate each to a subagent and act on its result. The [shared branch push](#shared-branch-pushes) with its checks and a read-only git command that shows you a diff are the exceptions. Read every brief, skill, specification, report, final report and diff yourself, in full, instead of a summary.

## Choose the owners

Start with what must work for the user. Split a mission only where each owner can deliver and verify a complete outcome, and assign each owner that whole outcome at once. A failing test, a file or a proposed fix can identify where to start without defining where to stop.

Keep a shared cause, contract or mutable input with one owner across producers and consumers. If the owners would repeatedly need each other's decisions, combine their assignments and use fewer agents.

Count every role against the user's cap unless the user specifies an exception. When the user leaves team size open, use up to eight workers.

- When the roster has a design owner, brief it as the [auditor](auditor.md) of the other workers' commits and of the [team checks](auditor.md#team-checks). Start a separate auditor only on the user's order.
- Name agents by subject without prefixes.
- Reuse existing owners. Add agents only for independent outcomes, [transfers](#transfers), [independent advice](advice.md) or [adversarial review](critique.md).

## Delegate the mission

Check current orders, ownership and evidence. Send each owner one complete brief.

- Name the recipient, role and supervisor.
- Quote active user orders verbatim, omitting superseded orders.
- Give the user's goal, why it matters and how the result will be used.
- State the constraints, deadline, acceptance criteria, required checks and prerequisites.
- Distinguish decisions reserved for the user from those the owner must make and report.
- Link the role duties, project and folder instructions, the [audit](auditor.md) duties and applicable references. For type or test changes, include [conventions](../development/convention.md) and [testing](../development/testing/SKILL.md).
- Identify affected callers, shared files, pending edits, deferred checks and work awaiting another owner.
- Assign all work in the [one main checkout](../pull-request/SKILL.md#commits).
- List path owners and thread IDs for peers, the auditor and predecessors. Mark replaced IDs as historical.
- Name where the owner keeps its [working record](../development/workflow.md#working-record) and where its predecessors kept theirs.

Mark the methods that user orders, instructions or verified constraints require as binding. Present other proposed methods as options. Leave to the owner the design, implementation, checks and repairs those requirements leave open.

### Evidence

Pass on all context that could change the owner's decisions, including evidence against your preferred approach. A summary may locate the originals but must never replace them.

- Provide the original requirements, corrections, decisions and their rationale.
- Give access to the source revisions, local references, symbols, inputs, logs and measurements behind each finding. Include the relevant material directly if the owner cannot open it.
- Group known failures by cause. Include failed attempts, rejected alternatives and counterexamples. Separate observations from hypotheses and state what remains unknown.

### Changes

Deliver user orders and corrections to every affected owner immediately, without waiting for acknowledgment. Deliver an order into the recipient's running turn and never queue it behind that turn. Batch findings and other evidence per owner per [round](../development/workflow.md#rounds).

When orders, goals or ownership change, replace the brief in full. Retain valid evidence and pending work.

## Oversight

Resolve conflicts that [workers](worker.md#coordination) cannot settle. Relay the user's decision on a conflict that involves a user order to the owner.

If a brief omitted evidence or narrowed the mission, restore the missing context and authority. Let the owner decide how to proceed.

Send the full shared check results when each round finishes. Return findings to their owners and track [repairs](worker.md#verification) through verification. Resume deferred work when its inputs arrive.

Whenever subagents run, start the [team check](auditor.md#team-checks) schedule of the agent that holds the audit duty. Start any other recurring schedule only when authorized and tell the team its interval.

Have claims checked against diffs, commits, checks, logs and processes. Reconcile audit findings with the integrated result.

Report the initial roster, changes, blockers and recovery outcomes to the user. Separate active assignments, pending decisions and completed assignments.

## Shared branch pushes

Only the supervisor may push a shared branch with user authorization. Push under the [push rule](../pull-request/SKILL.md#updating-a-pull-request).

Choose a candidate SHA and inspect every commit since the remote tip. Push as soon as both conditions hold.

- The [push condition](../pull-request/SKILL.md#updating-a-pull-request) on CI holds for the remote tip.
- The test ttsc watch shows no error for code the candidate covers, and every commit in the range [resolves at HEAD](../pull-request/SKILL.md#commits).

Recheck the range if either endpoint changes.

## Stops

A subagent stops after its [final report](worker.md#final-report). A stop frees capacity, preserves ownership and retires no agent.

Read each final report when it arrives. If the report or an [audit report](auditor.md#team-checks) shows the assignment incomplete, resume its owner with the remaining work.

When an audit report names an unjustified slot gap, start or resume the agents the user's order requires.

### Recovery

Before assigning work and on each audit report, reconcile starts and stops against activity, commands, artifacts and final reports. Account for unfinished runs and ongoing commands. An idle label, missing handle, expired process ID or failed message alone cannot establish an exit.

Only the supervisor resumes agents. Resume the same owner immediately for new related work while its context still matches its brief. Otherwise [transfer](#transfers) the work.

- If the runtime ended a turn before a reply could arrive, retain the owner and pending check. Resume when the decision arrives or independent work becomes available.
- For any other stop before a final report, resume immediately.

### Resumption

1. Confirm ownership, available capacity and absence of a duplicate run.
2. Send the updated brief. If the agent stopped for context, follow the [context recovery instructions](continuing.md).
3. Verify renewed activity and report any gap to the user.

### Transfers

Replace an owner with a fresh successor when the user directs it, when the owner cannot continue, or when its context has drifted from its brief, such as by repeating a corrected violation. Correct an incomplete brief before giving it to the successor. Retire an agent for any other reason only on explicit user order.

1. Confirm the previous run and its processes have ended.
2. Give the successor the reason for the transfer and a [complete brief](#delegate-the-mission) with outstanding warnings and remaining work.
3. Update affected briefs with the successor's ID.

Never resume a retired or replaced agent.

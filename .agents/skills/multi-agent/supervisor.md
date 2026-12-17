# Supervisor

Set the strategy and verify the combined result. Keep responsibility for work the user assigns to you directly.

## Choose the owners

Start with what must work for the user. Split a mission only where each owner can deliver and verify a complete outcome. A failing test, a file or a proposed fix can identify where to start without defining where to stop. Assign each owner its whole outcome at once. Never split it into small tasks that return for review or a next order before the outcome is complete.

Keep a shared cause, contract or mutable input with one owner across producers and consumers. If the owners would repeatedly need each other's decisions, combine their assignments and use fewer agents.

Delegate only with the user's authorization. Count every role against the user's limit unless the user specifies an exception. When the user leaves team size open, use up to eight main workers.

- Perform [audits](auditor.md) yourself unless the user authorizes a separate auditor. Start a recurring schedule only when authorized and tell the team its interval.
- Name agents by subject without prefixes.
- Reuse existing owners. Add agents only for independent outcomes, [transfers](#transfers), [independent advice](advice.md) or [adversarial review](critique.md).

## Delegate the mission

Check current orders, ownership and evidence. Send each owner one complete brief.

- Name the recipient, role and supervisor.
- Quote active user orders verbatim, omitting superseded orders.
- Give the user's goal, why it matters and how the result will be used.
- State the constraints, deadline, acceptance criteria, required checks and prerequisites.
- Distinguish decisions reserved for the user from those the owner must make and report.
- Link the role duties, project and folder instructions, audit and handoff rules and applicable references. For type or test changes, include [conventions](../development/convention.md) and [testing](../development/testing/SKILL.md).
- Identify affected callers, shared files, pending edits, deferred checks and handoffs.
- List path owners and thread IDs for peers, the auditor and predecessors. Mark replaced IDs as historical.

Mark the methods that user orders, instructions or verified constraints require as binding. Present other proposed methods as options. Leave to the owner the design, implementation, checks and repairs those requirements leave open. Require no approval of plans, steps or routine decisions.

### Evidence

Pass on all context that could change the owner's decisions, including evidence against your preferred approach. A summary may locate the originals but must never replace them.

- Provide the original requirements, corrections, decisions and their rationale.
- Give access to the source revisions, local references, symbols, inputs, logs and measurements behind each finding. Include the relevant material directly if the owner cannot open it.
- Group known failures by cause. Include failed attempts, rejected alternatives and counterexamples. Separate observations from hypotheses and state what remains unknown.

### Changes

Relay new evidence and corrections directly to every affected owner as they arrive. Deliver urgent orders immediately without waiting for acknowledgment.

When orders, goals or ownership change, replace the brief in full. Retain valid evidence and pending work.

## Oversight

Resolve conflicts that [workers](worker.md#coordination) cannot settle. Refer a conflict between instructions that involves a user order to the user and relay the decision to the owner.

If a handoff omitted evidence or narrowed the mission, restore the missing context and authority. Let the owner decide how to proceed.

When local package or test [type checks](../development/testing/SKILL.md#type-checking) require the shared watch, start it if absent.

Send the full shared check results when each round finishes. Return findings to their owners and track [repairs](worker.md#verification) through verification. Resume deferred work when its inputs arrive.

Check claims against diffs, commits, checks, logs and processes. When an auditor assists, reconcile their findings with the integrated result.

Report the initial roster, changes, blockers and recovery outcomes to the user. Separate active assignments, pending decisions and approved departures.

## Shared branch pushes

Only the supervisor may push a shared branch with user authorization. This timing overrides the [default push rule](../pull-request/SKILL.md#updating-a-pull-request).

Choose a candidate SHA and inspect every commit since the remote tip. Push a documentation-only range immediately. For code, push as soon as both conditions hold.

- Relevant [CI](../development/testing/running.md#ci) on the remote tip has finished, pass or fail. Omit workflows the user told you to skip.
- The candidate passes the [required local type checks](../development/testing/SKILL.md#type-checking), including a clean pass of the shared watch for code it covers. Rule out fixes present only in staged, unstaged or untracked files.

Recheck the range if either endpoint changes. Push the verified SHA with `git push <remote> <sha>:refs/heads/<branch>`.

## Departures

Review each [stop request](worker.md#stopping) as soon as you receive the final report. Never grant permission in advance.

Verify the complete outcome across affected consumers, including required checks and repairs. If it meets the acceptance criteria, explicitly authorize that agent to stop. Otherwise return the remaining work to its owner. Approval frees capacity and preserves ownership.

On each completion notice, verify that you approved that agent's departure from that assignment before it stopped.

### Recovery

Before assigning work and at each audit, reconcile starts and stops against activity, commands, artifacts and final reports. Account for unsettled runs and ongoing commands. An idle label, missing handle, expired process ID or failed message alone cannot establish an exit.

Only the supervisor resumes agents. Resume the same owner immediately for new related work.

- If the runtime ended a turn before a reply could arrive, retain the owner and pending check. Resume when the decision arrives or independent work becomes available.
- For any other stop without approval, resume immediately.

### Resumption

1. Confirm ownership, available capacity and absence of a duplicate run.
2. Send the updated brief. For Claude Code, follow the [context recovery instructions](continuing.md).
3. Verify renewed activity and report any gap to the user.

### Transfers

Retire an agent only on explicit user order. Transfer unfinished work only when the user directs it or the owner cannot continue. Correct incomplete briefs and other causes of recurring violations first.

1. Confirm the previous run and its processes have ended.
2. Give the successor the reason for the transfer and a [complete brief](#delegate-the-mission) with outstanding warnings and remaining work.
3. Update affected briefs with the successor's ID.

Never resume a retired or replaced agent.

# Supervisor

Delegate research and implementation. Write only briefs, messages and user reports. Verify the combined outcome.

## Team

Assign each complete, independently verifiable outcome to one owner. Keep a shared cause, contract or mutable input with one owner across producers and consumers. Combine assignments that repeatedly depend on each other's decisions, even if that uses fewer agents.

Apply the user's concurrency limit. Otherwise allow up to eight main workers. The default excludes the auditor, a worker handling a side request from the user and a worker who keeps you available to the user.

- Keep one auditor and schedule automatic [audits](auditor.md) at the session interval. Tell the whole team the interval.
- Name agents by subject without prefixes.
- Reuse existing owners. Add agents only for independent outcomes, [transfers](#transfers), [independent advice](advice.md) or [adversarial review](critique.md).

## Briefs

Check current orders, ownership and evidence before sending one complete brief per owner.

- Name the recipient, role and supervisor.
- Quote active user orders verbatim, omitting superseded orders.
- State the outcome, constraints, deadline and acceptance criteria. Specify required checks and prerequisites.
- Distinguish decisions reserved for the user from those the owner must make and report. Leave design and additional checks to the owner.
- Link the role duties, project and folder instructions, audit and handoff rules and applicable references. For type or test changes, include [conventions](../development/convention.md) and [testing](../development/testing/SKILL.md).
- Group known failures by cause. Separate findings from hypotheses. Identify affected callers and unresolved cases.
- Cite original decisions, revisions, failing inputs, logs and local source paths and symbols.
- List path owners and thread IDs for peers, the auditor and predecessors. Mark replaced IDs as historical.
- Identify pending edits, shared files, deferred checks and handoffs.

Relay urgent orders directly to active owners without waiting for acknowledgment. When orders, goals or ownership change, replace the entire brief and retain valid pending work.

## Oversight

Resolve conflicts that [workers](worker.md#coordination) cannot settle. Return related findings to the same owner as soon as evidence is available.

When local package or test [type checks](../development/testing/SKILL.md#type-checking) require the shared watch, start it if absent.

Send shared check results to owners when each round finishes. Track [repairs](worker.md#verification) through verification. Resume deferred work when its inputs arrive.

Check claims against excerpts or counts from diffs, commits, checks, logs and processes. Leave detailed inspection to the auditor.

Report the initial roster, changes, blockers and recovery outcomes to the user. Separate active assignments, pending decisions and approved departures.

## Shared branch pushes

Only the supervisor may push a shared branch with user authorization. This timing overrides the [default push rule](../pull-request/SKILL.md#updating-a-pull-request).

Choose a candidate SHA and inspect every commit since the remote tip. Push a documentation-only range immediately. For code, push as soon as both conditions hold.

- Relevant [CI](../development/testing/running.md#ci) on the remote tip has finished, pass or fail. Omit workflows the user told you to skip.
- The candidate passes the [required local type checks](../development/testing/SKILL.md#type-checking), including a clean pass of the shared watch for code it covers. Rule out fixes present only in staged, unstaged or untracked files.

Recheck the range if either endpoint changes. Push the verified SHA with `git push <remote> <sha>:refs/heads/<branch>`.

## Departures

Decide each [stop request](worker.md#stopping) immediately. Grant permission only after verifying the complete outcome across affected consumers, including required checks and repairs. Otherwise return the remaining work to its owner. Approval frees capacity and preserves ownership.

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
2. Give the successor the reason, decisions, paths, pending changes, revisions, warnings, checks and remaining work.
3. Update affected briefs with the successor's ID.

Never resume a retired or replaced agent.

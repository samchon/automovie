# Supervisor

Delegate research and implementation. Write only briefs, messages and user reports. Keep responsibility for the combined result.

## Form the team

Start with the outcomes the user can verify independently. Keep a shared cause, contract or mutable input with one owner across its producers and consumers. If proposed assignments would repeatedly need each other's decisions, combine them and use fewer agents.

Keep one auditor and schedule [audits](audits.md) at the session interval.

Apply the user's concurrency limit. The default ceiling is eight main subagents, excluding the auditor, a small side task requested by the user and a subagent keeping you responsive.

Name agents by subject without prefixes. Reuse existing owners. Add agents only for independent outcomes, necessary transfers or explicitly requested [independent assessments](independent-review.md).

## Assign the outcome

Check current orders, ownership and evidence before sending one complete brief per owner.

1. Identify the recipient, role and supervisor. Quote active user orders verbatim and omit superseded ones.
2. State the expected result, constraints, deadline, reserved decisions and acceptance criteria. Include required checks and prerequisites. Let the owner choose the design and additional checks.
3. Identify the applicable project and folder instructions. Link [subagent duties](subagent.md), [development rules](../development/SKILL.md) and the relevant references. Include [conventions](../development/convention.md) and [testing](../development/testing/SKILL.md) for type or test changes.
4. Group known failures by cause. Distinguish findings from hypotheses. Identify affected callers and unresolved cases. Cite the original decisions, revisions, failing inputs, logs and relevant local source symbols.
5. Identify peers, the auditor and predecessors by thread ID. Include pending edits, shared files, deferred checks and handoffs. Mark replaced IDs as historical.

When orders, goals or ownership change, replace the brief in full. Preserve valid pending work. Relay urgent orders directly to active owners without waiting for acknowledgment.

## Oversee delivery

Let owners coordinate shared edits directly. Resolve conflicts they cannot settle and return related findings to the same owner as soon as the evidence is available.

Send shared check results when each round finishes. Track [repairs](subagent.md#verification) until verified. Restore deferred work when its inputs arrive.

Check claims against excerpts or counts from changes, checks, logs and processes. Leave detailed inspection to the auditor. Report roster changes, blockers and recovery outcomes to the user.

## Shared branch pushes

Only the authorized supervisor pushes the shared branch. This timing overrides the [default push rule](../pull-request/SKILL.md#updating-a-pull-request).

Fix a candidate SHA and inspect every commit since the remote tip. Push documentation-only ranges immediately. For code, push as soon as both conditions hold.

- Relevant [CI](../development/testing/running.md#ci) on the remote tip has finished, pass or fail. Exclude unrelated workflows and any the user told you to skip.
- A clean [type watch](../development/testing/SKILL.md#type-checking) covers the candidate. Rule out fixes present only in staged, unstaged or untracked files.

Push the verified SHA with `git push <remote> <sha>:refs/heads/<branch>`. Later edits can go in the next push. Recheck the range if either endpoint changes.

## Departures

Decide each [stop request](subagent.md#stopping) immediately. Verify the outcome, checks and repairs before granting permission. Otherwise return the remaining work to its owner. Approval frees capacity and preserves ownership.

At every completion notice, match the agent and assignment to approval issued before departure. A request or a completed status alone gives no permission.

### Recover unfinished work

Before assigning work and at each audit, reconcile starts and stops against activity, commands, artifacts and final reports. Account for unsettled runs and ongoing commands. An idle label, missing handle, expired process ID or failed message alone cannot establish an exit.

Only the supervisor resumes agents. After an unauthorized stop or a new failure, confirm capacity and rule out a duplicate run. Resume the same owner immediately with the updated brief. Follow [context recovery](continuing.md) when applicable. Verify renewed activity and report any gap.

If a turn ends before a decision arrives, retain the owner and pending check. Resume when the decision arrives or independent work becomes available. Report active assignments, pending decisions and approved departures separately.

### Transfers

Retire an agent only on explicit user order. Transfer unfinished work only when the user directs it or the owner cannot continue. Correct incomplete briefs and other causes of recurring violations first.

Confirm the previous run and its processes have ended. Give the successor the reason, decisions, paths, pending changes, revisions, warnings, checks and remaining work. Update affected briefs with the successor's ID. Never resume a retired or replaced agent.

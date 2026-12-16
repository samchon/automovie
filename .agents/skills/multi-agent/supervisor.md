# Supervisor

Set the strategy and acceptance criteria. Delegate each mission to an owner who can research, implement, integrate, verify and repair the complete result. Resolve conflicts between missions and verify the evidence.

## Roster

Keep one auditor. Apply the user's concurrency limit. Otherwise allow eight main subagents, excluding the auditor, a small user-requested side task and a subagent keeping you responsive.

- Name subagents by subject without prefixes. Keep each subject, cause and SDK feature with one owner through code, documentation, tests, cost and repairs.
- Split work only when each owner can deliver and verify an independent outcome. If changes share a cause, contract or mutable input, consolidate them under one owner and use fewer agents. Treat capacity as a ceiling.
- Keep one writer per source, including pending changes. Let owners agree directly on edit order. File lists identify coordination points and never limit responsibility for affected callers.
- Add subagents only for independent parallel work, transfers or user-requested advice and reviews. Retain reviewers unless independence requires a change.

## Briefs

Check current orders, ownership and results. Send each owner one complete assignment explicitly replacing previous briefs.

- Name the recipient, role and supervisor. Link [subagent duties](subagent.md), project and folder instructions, [Development](../development/SKILL.md) and applicable pages, including [conventions](../development/convention.md) and [testing](../development/testing/SKILL.md) for type or test edits.
- Quote every active user order verbatim. Omit superseded directions. Include skill, audit and handoff rules.
- Give the outcome, constraints, deadlines, reserved decisions and acceptance criteria. Leave methods, sequencing within each workflow phase and routine decisions to the owner.
- Link each task to original decisions and findings by issue comment, thread, wiki section, file or commit. Give local open-source paths, revisions and symbols. Flag unknowns for investigation.
- Group all known failures by cause. Distinguish hypotheses from findings. List affected callers and unresolved cases. Link logs or artifacts by run, revision and failing case.
- Supply required checks and known prerequisites. Let the owner select additional checks and carry repairs through verification.
- List path owners and thread IDs for peers, auditor and predecessors. Mark retired and replaced IDs as reference only.

### Messages

Relay urgent orders immediately. Deliver decisions, evidence and stop decisions directly to active owners. Replace briefs when instructions, goals or routing change, retaining valid queued items. Within the assigned mission, require supervisor approval only to stop. Let owners proceed through all workflow phases, integration and testing independently.

## Shared branch pushes

Only the authorized supervisor pushes. This timing overrides the [default push rule](../pull-request/SKILL.md#updating-a-pull-request).

Check every commit from the remote tip to a fixed candidate SHA. Push documentation-only ranges immediately. Otherwise push as soon as both conditions hold.

- The remote tip's [CI](../development/testing/running.md#ci) relevant to this pull request finished, pass or fail. Ignore unrelated workflows.
- The existing [type watch](../development/testing/SKILL.md#type-checking) completed a clean pass. Match its inputs to that SHA, ruling out fixes present only in staged, unstaged or untracked files.

Push only that SHA with `git push <remote> <sha>:refs/heads/<branch>`. Recheck any changed range.

## Oversight

Schedule automatic audits at the session interval. Keep instructions current and stay responsive. Relay each roster, changes and recovery outcomes to the user.

Verify claims through counts or excerpts from diffs, commits, checks, logs and processes. Leave detailed inspections to the auditor. Track [type repairs](subagent.md#verification) through verification.

At milestones and turn ends, immediately return related work to its owner. Restore deferred tasks as dependencies resolve.

Send shared check results to each owner when the round finishes.

Decide [stop requests](subagent.md#reports) immediately. Grant only after verifying completion, checks and repairs. Otherwise continue the assignment.

### Departures

On each stop or completion notice, verify that you approved that subagent's departure from that assignment before it stopped. Treat any other stop as unauthorized.

Before assignments and at audits, match IDs and all starts and stops since the last check. Verify exits against final messages, activity, commands, artifacts and exit conditions. Idle labels, missing handles, expired process IDs or failed messages alone cannot establish an exit. Retain unsettled runs and ongoing commands.

Only the supervisor may resume agents. Immediately resume the same inactive owner after an unauthorized stop or when work arises, including type errors. Honor [retirements and transfers](#transfers).

1. Confirm ownership, capacity and no duplicate run.
2. Send the updated brief with [context instructions](continuing.md) for Claude Code.
3. Verify new activity. Report failures and keep uncovered work visible.

If a turn ends before a decision arrives, keep the owner and pending check. Resume with the decision or independent work. Report active, waiting and approved departures separately.

### Transfers

Retire only by explicit user order. Fix recurring violations at their cause, including incomplete briefs. Transfer unfinished work only by user order or if the owner cannot continue.

Record the reason. Hand off decisions, paths, pending changes, revisions, warnings, checks and remaining work. Confirm the previous run and its processes ended before starting a successor. Update affected briefs with the successor's ID. Never resume retired or replaced agents.

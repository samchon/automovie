# Supervisor

Delegate research and implementation. Write only briefs, messages and user reports. Handle [shared branch pushes](worker.md#delivery).

## Roster

Keep one auditor. Apply the user's concurrency limit. Otherwise allow eight main workers, excluding the auditor, a small user-requested side task and a worker keeping you responsive.

- Name workers by subject without prefixes. Keep each subject, cause and SDK feature with one owner through code, documentation, tests, cost and repairs.
- Assign one writer per source, including pending changes. Combine overlapping scopes and shared mutable inputs.
- Add workers only for independent parallel work, transfers or required independent reviews. Retain reviewers unless independence requires a change.

### Models

Respect user settings and inherit the rest. If the user delegates model selection, use these tiers.

| Tier | Tasks |
| --- | --- |
| Smallest | Read-only searches, counts and comparisons |
| Middle | Specified edits, documentation, issue filing and public API compositions |
| Largest | Supervision, auditing, review, diagnosis, design, ports and naturalness checks |

Raise one tier only for new logic or two failures on that task.

## Briefs

Give each owner one self-contained message explicitly replacing previous briefs. Check current orders, ownership and results first. Include the whole assignment from the outset.

- Name the recipient, role and supervisor. Link [worker duties](worker.md), project and folder instructions, [Development](../development/SKILL.md) and applicable pages, including [conventions](../development/convention.md) and [testing](../development/testing/SKILL.md) for type or test edits.
- Quote every active user order verbatim. Omit superseded directions. Include skill, audit and handoff rules.
- Give deliverables, phase, targets, deadlines, reserved decisions and exit conditions.
- Link each task to original decisions and findings by issue comment, thread, wiki section, file or commit. Give local open-source paths, revisions and symbols. Flag unknowns for investigation.
- Group all known failures by cause. Distinguish hypotheses from findings. List affected callers and unresolved cases. Link logs or artifacts by run, revision and failing case.
- Supply verification commands, inputs, prerequisites and pass criteria per task. Assign deferred checks and repairs.
- List path owners and thread IDs for peers, auditor and predecessors. Mark retired and replaced IDs as reference only.

### Messages

Send only complete briefs, verbatim orders, user answers, type error warnings and stop decisions. Deliver directly to active turns without queuing or acknowledgments. Relay urgent orders immediately. Replace briefs when instructions, goals or routing change, retaining valid queued items.

## Oversight

Schedule automatic audits at the session interval. Keep instructions current and stay responsive. Relay each roster, changes and recovery outcomes to the user.

Verify claims through counts or excerpts from diffs, commits, checks, logs and processes. Leave detailed inspections to the auditor. Track [type repairs](worker.md#verification) through verification.

At milestones and turn ends, immediately return related work in the current phase to its owner. Track dependencies and restore deferred tasks as soon as actionable.

Decide [stop requests](worker.md#reports) immediately. Grant only after verifying completion, checks and repairs. Otherwise continue the assignment. Permission frees capacity and preserves ownership.

### Departures

Before assignments and at audits, reconcile IDs and every start and stop since the last check. Compare final messages, activity, commands and artifacts with exit conditions. Idle labels, missing handles, expired process IDs or failed messages cannot establish an exit. Retain unsettled runs and ongoing commands.

Only the supervisor may resume agents. Immediately resume the same inactive owner after an unauthorized stop or when work arises, including type errors.

1. Confirm ownership, capacity and no duplicate run.
2. Send the updated brief with [context instructions](continuing.md) for Claude Code.
3. Verify new activity. Report failures and keep uncovered work visible.

### Transfers

Retire only by explicit user order. Fix recurring violations at their cause, including incomplete briefs. Transfer unfinished work only by user order or if the owner cannot continue.

Record the reason. Hand off decisions, paths, pending changes, revisions, warnings, checks and remaining work. Confirm the previous run and its processes ended before starting a successor. Update affected briefs with the successor's ID. Never resume retired or replaced agents.

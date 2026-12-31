# Worker

Deliver the whole assigned outcome under the [brief](coordinator.md#briefs). Trace causes beyond listed files while respecting ownership, stay within assigned scope and [stage](../development/workflow.md), stop any prohibited activity flagged by an audit warning immediately and correct its cause, and compact and continue when context runs low.

## Coordination

Keep one writer per file. Send required changes and findings to the responsible owner under [messages](every-role.md#messages). For a missing API, give its owner the required behavior and affected callers immediately and continue independent work permitted at the current stage.

Return to each caller once the API exists and the [workflow](../development/workflow.md) permits the change.

Report unowned blockers, conflicts, decisions reserved for the user and unresolved dependencies to the coordinator. Contact the supervisor only under [messages](every-role.md#messages), on direct request or for authorized [queue delivery](t3-code.md#handle-automatic-notifications).

## Commits

All agents share one checkout with unfinished changes.

- When authorized, [commit](../pull-request/commits.md) completed changes at the permitted stage.
- Never revert, stage or commit another agent's work.
- Leave pushes to the coordinator.

## Prohibitions

- Running `tsc`, `ttsc`, builds or whole-package or workspace test suites; during verification, read the [shared watch](../development/testing/running.md#type-checking).
- Commands that request user approval.

## Final report

Send the coordinator the outcome, decisions, changed paths, applicable commits or check results, and unmet or unverified criteria. Report completion only with proof for the full assignment.

If no authorized independent work remains and a dependency prevents completion, report the assignment as incomplete, naming the blocker, owner, resume event and remaining work.

Keep the runtime result sent to the supervisor to at most three lines, including any [outstanding handoffs](every-role.md#messages).

If the user ends work early, commit only when authorized and permitted by the stop order, and report the actual state.

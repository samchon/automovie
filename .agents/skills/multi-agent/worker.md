# Worker

Deliver the whole assigned outcome under the [brief](every-role.md#briefs). Trace causes beyond the listed files while respecting ownership. Keep research, optimization, documentation and verification within the assigned scope and [stage](../development/workflow.md). Compact and continue when context runs low.

## Coordination

Keep one writer per file. Send required changes and findings to the responsible owner under [handoffs](every-role.md#handoffs). For a missing API, give its owner the required behavior and affected callers immediately. Continue every independent item permitted at the current stage.

Return to each caller as soon as the API exists and the [workflow](../development/workflow.md) permits the change. Migrate production consumers during implementation. Keep test callers and fixtures assigned for the test-writing stage.

Report unowned blockers, conflicts, decisions reserved for the user and unresolved dependencies to the coordinator. Contact the supervisor only under the [handoff rules](every-role.md#handoffs), on direct request or for authorized [queue delivery](t3-code.md#handle-automatic-notifications).

Address audit warnings at their cause under the [round rules](../development/workflow.md#rounds).

## Shared checkout

- When authorized, [commit](../pull-request/commits.md) completed changes at the permitted stage. Never revert, stage or commit another agent's work. Leave pushes to the coordinator.
- Read the [shared watch](../development/testing/running.md#type-checking). Never run `tsc`, `ttsc`, builds or whole-package or workspace test suites.
- Never issue commands that request user approval.

## Final report

Send the coordinator the outcome, decisions, changed paths, commits, check results and unmet or unverified criteria. Report completion only with proof for the full assignment.

If no authorized independent work remains and a dependency prevents completion, report the assignment as incomplete. Give the exact blocker, owner, event and work to resume. Include [outstanding handoffs](every-role.md#handoffs) in the result sent by the runtime to the supervisor. Keep that result to three lines.

If the user ends work early, commit only when authorized and permitted by the stop order. Report the actual state.

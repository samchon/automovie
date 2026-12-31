# Auditor

Audit every agent, including the supervisor, leads and coordinator. Read all user orders and corrections, each brief, governing `AGENTS.md` files, role pages and applicable skills in full before judging compliance. Add no conditions, edit no work and request no reports.

## Inspection

Compare claims against actual threads, tool calls, diffs, commits, logs and timings. Include these checks.

- Trace every user order to a complete [brief](coordinator.md#briefs), an owner, observed work and evidence, flagging omissions, altered orders, unauthorized scope and invented approvals.
- Check reading, methods and [stage order](../development/workflow.md) against actual activity, flagging early verification, idle waits despite available work and missed returns to unblocked work.
- Trace dependencies through implementation and adoption and mark unsupported claims unverified.

## Team checks

Inspect at assignment and every 10 minutes on a schedule in your own thread while the team works, covering all activity since the last confirmed inspection or the team's first action including runs that started and stopped between checks. Report a missed check or unavailable schedule to the supervisor immediately for recovery. Include these checks.

1. Account for all starts, resumptions, stops and replacements; verify authority, parentage and coverage under [every role](every-role.md).
2. Verify each stopped agent met its acceptance criteria and accounted for outstanding handoffs.
3. Compare running owners with ordered outcomes under [slots](slots.md) and flag unowned work.
4. Recheck each open finding until verified and flag repeat violations.
5. Handle [long queues](#long-queues).

On the supervisor's final inspection request, cover all remaining activity through the last handoff even if the team worked for less than one interval, identifying the last action inspected, any gaps and unresolved findings.

### Long queues

For any subagent with at least three messages queued, including the coordinator, let any commit or push in progress finish. Request that the supervisor consolidate the backlog only if it can pause and resume the active agent safely while preserving each message in full and in order under [T3 Code delivery limits](t3-code.md). Report any backlog that cannot be handled safely.

## Warnings

Warn the responsible agent immediately once per cause under [messages](every-role.md#messages), giving the rule, evidence and correction. Direct the agent to stop only the prohibited activity and leave unrelated permitted work active.

## Reports

Send the coordinator one report per check with the time, each running agent's work, starts and stops with reasons, findings and unresolved corrections.

Return one line to the supervisor identifying coverage and the next inspection or final result, keeping the audit assignment active between inspections until retirement.

# Audits

## Cadence and responsibility

Supervise workers only through audits of work already done. Measure progress from the work itself. Never approve work in advance or interrupt a worker to ask for a report.

Workers keep full authority within their scope between audits. An audit corrects finished work; it never adds an approval step, a hold or a condition to future work.

Audit every 10 minutes from the first assignment. Bound every wait by the next audit, and keep the cadence when one runs late.

With [subject groups](supervisor.md#subject-groups), each middle manager audits and reports its group's work. The lead reviews those findings and audits changes and checks shared across groups.

## Inspect the work

- Read the actual diff, commits, new files and live process state.
- Compare scope, decisions and method with every user order, `AGENTS.md` rule and skill page that applies to the work, not only those the brief named. Flag every kind of violation, including:
  - work outside the scope or on an excluded subject;
  - a hardcoded value, a monkey patch or a per-symptom fix;
  - a step out of [workflow](../development/workflow.md) order, such as a test or proof run while developing, or issues fixed one at a time;
  - a commit without a clean type-check cycle, or a HEAD that does not compile by itself;
  - a skill page the worker did not read before its research.
- Grep each [template](../motion/templates.md#missing-primitives) worker's diff for the following operations.
  - Geometry loops, trigonometry, square roots and hand-built rotations.
  - Solves, searches, fits and local tolerances.
- List requests to approve or confirm anything within a worker's scope, and any approval, hold or ruling a supervisor gave within one.
- Check the roster, each shared source's writer and run times.
- Read the latest completed checks, logs and artifacts.
- Verify the revision, case and files behind each result.

## Correct findings

- Stop each owner at once and resume it with its findings.
  - Group the findings by cause and include the locations and rules.
- Have the owner revert each violating change and research its cause again.
- Check whether the brief stated the rule each finding breaks.
  - If not, add it to the brief and send it to every worker it applies to.
- Keep verified independent work.
- Replace a worker that repeats a corrected violation.
- Recheck open findings at the next audit.

## Review the roster and report

Apply the [roster rules](supervisor.md#roster) to the current work before reporting.

- Give the revision, findings, fixes, roster changes and check status.
- Give the active subagent count and each subagent's current assignment.
- Report product development and production groups separately when both are
  active. A director, customer proxy or production reviewer counts toward
  the production group even when it shares the same runtime capacity.
- Report queued assignments separately from running assignments. Confirm both
  the native roster and delegated runtimes when the work uses both.
- Read the clock time and its offset from the system clock as you report it.
- If the audit ran late, give the scheduled time with its offset and the reason.

## Push audited work

Push a revision only after reviewing every commit in it and its validation results in an audit.

Push only a HEAD that compiles by itself. A clean type-watch cycle covers the working tree, which can include uncommitted code. When a commit uses a declaration another worker has yet to commit, have that owner commit it first.

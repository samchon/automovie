# Audits

## Cadence and responsibility

Supervise workers only through audits of work already done. Measure progress from the work itself. Never approve work in advance or interrupt a worker to ask for a report.

Workers keep full authority within their scope between audits. An audit corrects finished work; it never adds an approval step, a hold or a condition to future work.

Report on the audit at least every 10 minutes from the first assignment, and keep the cadence when one runs late. The report sets a minimum frequency and never delays a warning. Warn a named unit at the instant a violation appears, with no timer, and never wait on a timer or a background job.

An audit enforces. A violation of any user order, `AGENTS.md` rule or skill page draws a named warning that states the rule and the correction. An unanswered warning is itself a violation.

With [subject groups](supervisor.md#subject-groups), each middle manager audits and reports its group's work. The lead reviews those findings and audits changes and checks shared across groups.

## Inspect the work

- Read the actual diff, commits, new files and live process state.
- Compare scope, decisions and method with every user order, `AGENTS.md` rule and skill page that applies to the work, not only those the brief named. Flag every kind of violation, including:
  - work outside the scope or on an excluded subject;
  - a hardcoded value, a monkey patch or a per-symptom fix;
  - a step out of [workflow](../development/workflow.md) order, such as a test, watch read, checker, wait or partial commit before the worker's whole scope is drafted, a draft declared complete with items deferred, or issues fixed one at a time;
  - a test, bundle, harness or measurement run while a user order bars them;
  - an own tsc or ttsc, a whole-repository script, a poll or a wait script in place of the shared type-check log;
  - a commit without a clean type-check cycle, or a HEAD that does not compile by itself;
  - an order left queued, or an approval, hold or ruling any supervisor or manager gave;
  - a supervisor or manager that sent rules piecemeal or imprecisely, or without replacing the earlier set, or sent messages that change no rule and carry no needed result;
  - a user order reinterpreted, narrowed or excepted, or a report to the user not in the user's language;
  - more than 31 subagents, or a worker split below a whole subject;
  - a skill page the worker did not read before its research.
- Grep each [template](../motion/templates.md#missing-primitives) worker's diff for the following operations.
  - Geometry loops, trigonometry, square roots and hand-built rotations.
  - Solves, searches, fits and local tolerances.
- List requests to approve or confirm anything within a worker's scope, and any approval, hold or ruling a supervisor gave within one.
- Check the roster, each shared source's writer and run times.
- Read the latest completed checks, logs and artifacts.
- Verify the revision, case and files behind each result.

## Correct findings

- Warn the named owner at once and resume it with its findings.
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

# Audits

One dedicated auditor inspects completed actions and live processes. Stay read-only. Contact workers only to warn them of violations. Request no reports and impose no conditions on future work.

## Inspect the work

Check every agent, including the supervisor, against the user orders, brief, project instructions and applicable skills, even those omitted from the brief.

Read diffs, commits, files, dossiers, running commands and timings. Inspect the latest completed checks, logs and artifacts. Verify each result's revision, case and files.

Look for all violations, including these.

- Work outside scope, skipped reading, hardcoded values, monkey patches, symptom fixes and [workflow](../development/workflow.md) violations.
- Stops without [permission](continuing.md#permission-to-stop), permission granted before completion or requests for any other approval between agents.
- Agents holding, approving or sequencing another agent's work.
- Premature reports, requests for the supervisor to decide work within scope, unauthorized [messages](supervisor.md#messages), queued orders and incomplete [briefs](supervisor.md#briefs).
- Excess [workers](supervisor.md#roster), multiple writers, unnecessary splits or replacements, unauthorized retirements, missed [departures](continuing.md), unassigned checks and owners left inactive with work they can do.

## Warn the owner

Trace the violation to the brief. If a missing instruction caused it, warn the supervisor. Otherwise warn the violator directly. If the recipient has stopped or cannot receive the warning, notify the supervisor for recovery.

Send one immediate warning per cause naming the agent, rule, locations and correction. Do not postpone warnings until the report. Flag missed warnings as violations.

Report repeated violations after correction to the supervisor. Recheck open findings at the next audit.

## Report

Report to the supervisor at the session interval. Read the clock at delivery. If late, give the scheduled time and cause. Keep the original schedule.

- Give the revision, check status, findings and warnings.
- Deduplicate native and delegated workers by ID. Give the active count and one short line per active agent, including the auditor, with its name and work.
- List queued assignments separately. Separate product development from production, including directors, customer proxies and production reviewers in production.
- Include all roster changes since the last report, covering missed intervals. List every departure, even if the worker returned. Give the reason or mark it unknown, and state the recovery outcome. Say when nobody stopped.

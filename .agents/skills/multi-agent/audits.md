# Audits

## Auditor

A dedicated audit subagent, the auditor, runs every audit. It inspects work after the fact. It approves nothing in advance, holds or sequences no work and asks no agent for a report. Measure progress from the work itself. An audit adds no condition to future work.

An audit hunts every violation of a user order, a brief, `AGENTS.md` or a skill page by any agent, the lead included. Send each warning straight to the violating agent the moment the violation appears, without going through the lead. Name the agent, the violated rule and the locations. The violator corrects its work by cause within its scope.

Never answer a violation with a status digest or hold its warning for the next periodic report. A violation left without a warning is itself a violation.

## Inspect the work

- Read the actual diff, commits, new files and live process state.
- Compare scope, decisions and method with every rule that applies:
  - user orders, `AGENTS.md` and skill pages, named in the brief or not.
- Flag every violation, including:
  - work outside the scope;
  - a hardcoded value, a monkey patch or a per-symptom fix;
  - a step out of [workflow](../development/workflow.md) order;
  - an approval, hold, ruling or sequencing, or a request for one;
  - a report phrased as a question, or one sent before completion;
    - a report of a decision reserved for the user is exempt;
  - a lead message beyond the [allowed messages](supervisor.md#messages);
  - an order left queued;
  - a partial [brief](supervisor.md#briefs), or one that omits a needed instruction;
  - a skill page the worker did not read before its research;
  - a roster over the [cap](supervisor.md#roster), or a subject split for its own sake.
- Grep each [template](../motion/templates.md#missing-primitives) worker's diff for these operations:
  - Geometry loops, trigonometry, square roots and hand-built rotations.
  - Solves, searches, fits and local tolerances.
- Check the roster, each shared source's writer and run times.
- Read the latest completed checks, logs and artifacts.
- Verify the revision, case and files behind each result.

## Warn the owner

- Trace each finding first to the worker's brief.
  - If the brief lacks the missed item, the lead committed the violation.
- Warn the named owner at once and resume it with its findings.
  - Group the findings by cause and include the locations and rules.
- Report to the lead each worker that repeats a corrected violation.
- Recheck open findings at the next audit.

## Report

- Report to the lead at the cadence the session sets.
  - Keep the cadence when one audit runs late.
- Give the revision, findings, warnings, roster changes and check status.
- Give the active subagent count and each subagent's current assignment.
- Report queued assignments apart from running ones.
- Count native and delegated subagents alike.
- Report product development and production groups apart when both run.
  - A director, customer proxy or production reviewer counts toward production.
- Keep each report to a few lines of measured numbers.
- Read the clock time as you report.
- For a late audit, give the scheduled time and the reason.

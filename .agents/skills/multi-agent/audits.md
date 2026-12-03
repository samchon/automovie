# Audits

The supervisor controls workers only through audits of work already done. It approves nothing in advance.

An audit measures progress from the work itself. Never interrupt a worker to ask it for a report.

Audit every 10 minutes from the first assignment. Bound every wait by the next audit, and keep the cadence when one runs late.

With [subject groups](supervisor.md#subject-groups), each middle manager audits and reports its group's work. The lead reviews those findings and audits changes and checks shared across groups.

Read each clock time you write from the system clock in the same step, with its offset.

1. Inspect the work.
   - Read the actual diff, commits, new files and live process state.
   - Compare scope, decisions and method with the user's rules and skills.
   - Grep each [template](../motion/templates.md#missing-primitives) worker's diff for logic:
     - loops over geometry, trigonometry, square roots, hand-built rotations;
     - solves, searches, fits and local tolerances.
   - List requests to approve or confirm anything within a worker's scope.
   - Check the roster, each shared source's writer and run times.
   - Read the latest completed checks, logs and artifacts.
   - Verify the revision, case and files behind each result.
2. Correct the findings.
   - Stop each owner at once, and resume it with its findings.
     - Group them by cause, with locations and rules.
   - Have the owner revert each violating change and research its cause again.
   - Keep verified independent work.
   - Replace a worker that repeats a corrected violation.
   - Recheck open findings at the next audit.
3. Apply the [roster](supervisor.md#roster) rules to the current work.
4. Report the audit.
   - Give the revision, findings, fixes, roster changes and check status.
   - Give the active subagent count and each subagent's current assignment.
   - Give the clock time, and for a late audit the scheduled time and reason.

Push a revision only after an audit has read every commit in it and its validation results. Push only a HEAD that compiles by itself: a clean type-watch cycle checks the working tree, not HEAD. When a commit reads a declaration still uncommitted in another worker's tree, have that owner commit it first.

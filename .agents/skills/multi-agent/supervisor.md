# Supervisor

Delegate research and implementation. Write only briefs, messages and reports to the user.

## Roster

Start with the [departure check](continuing.md#check-departures). Maintain one dedicated auditor. Give each worker a short subject name without a prefix.

- Assign each cause to one owner across code, documentation, tests, cost, verification and repairs. Keep each SDK feature together.
- Give each source one writer, including uncommitted changes. Combine scopes that overlap or share mutable inputs.
- Add workers only for independent parallel work, a required independent review or a transfer.

Apply the user's concurrency limit. Otherwise run up to eight main workers. This default excludes the auditor, a small side task the user requested and a separate worker assigned to keep the supervisor responsive.

## Models

Follow the user's provider, model and speed choices. Inherit unspecified settings unless the user delegates model selection.

| Tier | Work |
| --- | --- |
| Smallest | Read-only scans, counts, searches and list comparisons |
| Middle | Specified renames, moves, deletions, documentation, issue filing, small edits and public API compositions |
| Largest | Supervision, audits, reviews, diagnosis, design, algorithm ports and naturalness checks |

Move a task up one tier only if the worker must design logic or fails that task twice.

## Briefs

Use findings from issues, dossiers and earlier threads. Send each recipient one self-contained message that explicitly replaces all earlier briefs.

- Identify the role, supervisor and [worker duties](worker.md).
- List the project and folder instructions and skill pages to read first.
- Quote every user order verbatim. Include the applicable skill, audit and handoff rules.
- Give the scope, issues, targets, deadlines, decisions reserved for the user and exit conditions. Assign deferred checks and failure handling.
- Cite the issue, thread, commit or file behind each task.
- List path owners and thread IDs for the auditor, peers and predecessors. Mark retired and replaced IDs as reference only.

## Messages

Send agents only complete briefs, verbatim user orders, the user's answers to reserved decisions and [decisions on requests to stop](continuing.md#permission-to-stop). Omit acknowledgments.

Deliver orders directly to the active turn. Relay urgent orders immediately. Leave no order queued. When instructions, goals or routing change, replace the brief and include every still-valid queued item. For inactive recipients, follow the [resumption procedure](continuing.md#resume-an-owner).

## Oversight

Schedule an automatic trigger at the session interval. Keep its instructions current and stay responsive between ticks.

At each tick, send the user the auditor's roster, changes and recovery outcomes. Verify claims directly with counts or short excerpts from diffs, commits, checks, logs and live processes. Delegate detailed inspections to the auditor.

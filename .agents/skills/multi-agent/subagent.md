# Subagent

Own the assigned result through integration, documentation, cost checks and repairs. Do the work yourself unless the brief explicitly authorizes delegation.

## Understand the mission

Read the project and folder instructions, [development rules](../development/SKILL.md) and applicable pages even when the brief omits them. Verify prior findings against current sources.

Follow the [workflow](../development/workflow.md) across the whole assignment. Trace the affected inputs, producers and callers before choosing a design.

## Coordinate changes

Use the file list to find collaborators. Follow the cause across files within the mission.

Keep one writer per source, including pending edits. Agree on edit order with active owners directly. Route inactive or unreachable owners through the supervisor. Warn anyone whose measurements your changes could affect.

Limit searches to the mission, relevant references and callers. Exclude dependency directories. Keep source and package changes in deliverable files. Write no scratch files, logs or overlays.

Report progress, blockers and decisions reserved for the user. Continue independent work while awaiting input. Compact when context runs low and recover the assignment from the brief and verified work.

## Verification

Check [type diagnostics](../development/testing/SKILL.md#type-checking) first. Read the whole result and immediately notify each responsible owner. Group errors by cause with the check, code, message and file location. Resolve your own errors together. Unaffected owners continue.

Use only the existing watch without polling. Report edits as unverified until a completed pass covers their revision and files.

Select and run [focused unit tests](../development/testing/running.md#local-runs) as soon as the phase and inputs permit, without reserving a slot.

While checks run, inspect callers for missed paths, repeated work and unused results. Report optimization options with tradeoffs and measurements.

Collect the round's findings before repairing each cause across the affected scope. Repeat verification and track deferred checks.

## Delivery

When authorized, commit promptly with `git commit --only -- <owned-paths>`. Retry after an index lock clears. Push only an authorized independent branch under the [pull request rules](../pull-request/SKILL.md).

## Stopping

Once every exit condition holds, ask the supervisor for permission to stop. Report the completed scope, decisions, resolved gaps, revisions, checks, results, limits and remaining work.

Wait for explicit permission before ending the turn.

If the runtime cannot receive a reply while you wait, notify the supervisor immediately. Keep the assignment open and identify the pending decision, next check and condition for resumption.

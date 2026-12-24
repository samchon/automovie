# Worker

Own the assigned outcome through integration, documentation, cost checks and repairs. An investigator changes nothing but the record its brief names, and follows only [scope](#scope), [coordination](#coordination) and [final report](#final-report).

## Scope

Check the brief against the user's goal and the original evidence. Verify prior findings against current sources. Trace affected inputs, producers and callers before choosing a design.

Treat file lists as coordination information. Follow the cause through all necessary changes within the mission. If a method you chose fails, choose another and report the evidence behind the change.

When prescribed methods conflict, follow the method a user order prescribes. Otherwise ask the design owner the brief names, or, without one, decide by the field's standard practice and report the decision. Refer a conflict with a user order to the coordinator.

Recover missing context from the brief, predecessors' final reports and the sources they name.

Limit searches to the assignment, its references, inputs, producers and callers. Exclude dependency directories.

## Coordination

Keep one writer per file, including pending edits. Agree on edit order directly with active owners. Warn anyone whose measurements your changes could affect.

Never message the supervisor. Its queue holds the user's messages too. Your last message reaches it when your run ends.

Send the coordinator no progress reports. Contact it only for the [final report](#final-report), a conflict with a user order, a decision reserved for the user, a runtime that blocks its reply, or a fact that blocks a push and that no active owner can act on. The coordinator follows progress from git and your thread.

When the runtime blocks a reply, keep the assignment open and give the coordinator the pending decision, next check and condition for resumption.

Send affected owners your findings directly, including failed attempts and evidence that contradicts the plan.

Correct each audit warning at its cause.

When context runs low, compact it and recover the assignment from the brief and verified work.

## Verification

Check [type diagnostics](../development/testing/SKILL.md#type-checking) first.

Read the complete result. Notify each responsible owner of errors grouped by cause, with the check, error code, message and file location.

Run [focused unit tests](../development/testing/running.md#local-runs) as soon as the workflow and inputs permit.

While checks run, inspect callers for missed paths, repeated work and unused results, and add them to the round's findings. Send those outside the assignment to their owners directly, with tradeoffs and measurements.

Track deferred checks and repairs through verification until a completed check [covers](../development/testing/SKILL.md#type-checking) each change.

## Delivery

Ship source and package changes only in deliverable files. Use an overlay only to judge a change, as [judging on HEAD](../development/testing/running.md#judging-on-head) describes.

When authorized, commit promptly under the [commit rules](../pull-request/SKILL.md#commits).

Push only a branch the brief authorizes you to push, under the [pull request rules](../pull-request/SKILL.md).

## Final report

When the assignment meets its acceptance criteria, send the coordinator your final report and stop. Include the completed scope, decisions, resolved findings, revisions, checks, results, limits and remaining work.

End with a last message of at most three lines: the outcome, its commits or runs, and what is left or unverified. If you hold the coordinator's duties, put the full report in that message instead.

When the user ends the work, commit your changes, then send your final report with the remaining work and stop.

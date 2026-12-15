# Continuing

Keep each assignment with its owner across turns, including verification and repairs. Retain reviewers unless a new independent review requires a different reviewer.

## Continue the work

At each milestone or turn end, the supervisor immediately checks the whole mission for related work the owner can do in the current phase. Keep that work with the owner and update the brief when the scope changes.

While CI, a command, a reply or another session is pending, the owner continues related research, implementation or review allowed in that phase. The supervisor tracks dependencies and returns each deferred check or repair to its owner as soon as it can start.

## Permission to stop

Every subagent, including the auditor, needs the supervisor's permission to end its turn. This is the only approval between agents. No agent may delay or dictate the order of another agent's work, commits or pushes.

1. Once every exit condition holds, the subagent sends the supervisor a request to stop. Give the completed scope, revisions, verification results and any remaining work.
2. The supervisor checks the results and remaining work immediately. Grant permission only when the assignment, including verification and repairs, is complete. Otherwise keep the owner working under the current or updated brief.
3. The subagent ends its turn only after an explicit grant. A milestone, pending check or silence grants no permission.

An approved stop frees the running slot and preserves ownership.

## Check departures

At each audit and before assigning work, the supervisor compares the roster with start and stop events since the last check. Include agents who started and stopped between checks.

Match IDs across tools. Check final messages, recent activity, running commands and artifacts against the exit conditions. An idle label, a missing handle, an expired process ID or a failed message alone cannot confirm an exit. Keep the assignment with its owner while a run remains unsettled or a command continues.

## Resume an owner

Only the supervisor may resume an agent. Immediately resume the same owner after an unauthorized stop or when new work arises after an approved stop. Never resume a retired or replaced agent.

1. Confirm ownership, available capacity and the absence of a duplicate run.
2. Send one complete updated brief. If context ran low, have the owner compact and continue.
3. Confirm execution from new activity. Report any failure and keep the assignment visible until covered.

## Retire or replace

Retire an agent only on an explicit user order. Correct repeated violations at their cause, including any omission in the brief. Transfer unfinished work only if the user directs it or the owner cannot continue.

Record the reason and hand off decisions, paths, pending changes, revisions, warnings, checks and remaining work. Confirm the previous run has ended and no associated process remains before starting a successor. Update affected briefs with the new owner and ID.

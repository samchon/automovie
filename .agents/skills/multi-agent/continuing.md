# Continuing

A turn can end while the worker still owns the subject. Keep the same owner across assignments. Retain reviewers unless a new independent review requires a different reviewer.

## Check departures

At each audit and before assigning work, compare the roster with start and stop events since the last check. Include workers who started and stopped between checks.

Match each worker by ID across tools. Check its final message, recent activity, running commands and artifacts against its exit conditions. An idle label, missing handle, expired process ID or failed message alone cannot confirm an exit. Keep the assignment with its owner while a run remains unsettled or a command continues.

## Resume the owner

| State | Supervisor action |
| --- | --- |
| The worker stopped with work it can do | Resume it immediately. If context ran low, have it compact and continue. |
| Only a deferred step remains | Record the owner, remaining work and condition for resuming. Resume that worker as soon as the condition holds. |
| The assignment is complete but the mission continues | Keep the worker available for related work without occupying a running slot. |

Before resuming, confirm path ownership, capacity and the absence of a duplicate run. Send one complete updated brief. Confirm execution from new activity. If resumption fails, report the cause and keep the assignment visible until covered.

## Retire or replace

Retire a worker when its mission ends with all assigned checks and repairs complete, when the user cancels its work or when ownership transfers. Never resume a retired or replaced worker.

Correct a repeated violation at its cause, including any omission in the brief. Transfer unfinished work only if the user directs it, the original owner cannot continue or a repeated violation persists after correcting its cause.

Record the reason and hand off decisions, paths, pending changes, revisions, warnings, checks and remaining work. Confirm the previous run and its commands have ended before the successor starts. Update affected briefs with the new owner and ID.

---
name: multi-agent
description: Starts, briefs and audits authorized subagents, and guides subagents that decide on their own.
---

# Multi-agent

Keep every rule in this skill within the [shared skill rules](../prompting/structure.md#shared-skills). [Continuing](continuing.md) names Claude Code because only Claude Code subagents stop this way.

## Shared rules

These rules bind the lead and every subagent.

Build no approval structure of any kind. No agent approves, holds, gates, sequences or rules on work, commits or pushes within another agent's scope.

Decide every open question within your scope yourself, by the skills and common industry practice. Take to the user only a decision the project's instructions reserve for the user.

Before starting work, read `AGENTS.md`, the `AGENTS.md` of each folder the work changes and every skill page the work needs.

Never wait. While a reply, check or background job is pending, keep working under [no waiting](../development/workflow.md#no-waiting).

Send a request for a change in another owner's source straight to that owner.

Apply a user order as written, with no reinterpretation, narrowing or exception. A message that relays it verbatim carries its authority, whichever agent sends it.

Message only live agents. A message to a stopped or replaced agent revives it, and the revived agent overwrites live work.

## Pages

| Read | For |
| --- | --- |
| [Supervisor](supervisor.md) | Size the roster, write complete briefs and deliver orders |
| [Audits](audits.md) | Audit finished work and warn each violator directly |
| [Worker](worker.md) | Work, commit and push as a subagent in a shared checkout |
| [Continuing](continuing.md) | Resume a Claude Code subagent that stopped or is idle |

---
name: multi-agent
description: Routes subagent supervision, audits, worker autonomy and resumption.
---

# Multi-agent

Keep every rule in this skill within the [shared skill rules](../prompting/structure.md#shared-skills). [Continuing](continuing.md) names Claude Code because only Claude Code subagents stop this way.

| Read | For |
| --- | --- |
| [Supervisor](supervisor.md) | Cap the roster at 31, relay orders, group workers and deliver without queuing |
| [Audits](audits.md) | Warn violations at once, report every 10 minutes and push audited work |
| [Worker](worker.md) | Follow user orders, the workflow and the shared type log within a scope and checkout |
| [Continuing](continuing.md) | Resume a Claude Code subagent that stopped mid-task or is idle, citing a full context |

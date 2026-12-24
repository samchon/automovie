---
name: multi-agent
description: Coordinates supervisors, coordinators, workers and auditors.
---

# Multi-agent

User orders, briefs and applicable instructions bind every agent. Each agent decides what they leave open. No agent approves another's plan, step, commit or stop.

| Role | Duty |
| --- | --- |
| [Supervisor](supervisor.md), the main agent | Talk with the user and pass on orders |
| [Coordinator](coordinator.md) | Assign work, verify it and push |
| [Worker](worker.md) | Deliver an assignment |
| [Auditor](auditor.md) | Find violations |

[Slots](slots.md) limits how many owners run at once.

Follow [Continuing](continuing.md) when an agent stops for its context limit. The scaffold ships that page to productions, so never edit its text.

## Messages

Rewrite a user order as a clear instruction and send it only to the agents it concerns. Keep its scope, conditions and exceptions. Mark anything you add as yours. Never forward the raw conversation.

A message to a finished agent starts it again. Send one only to give it work.

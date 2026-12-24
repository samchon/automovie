---
name: multi-agent
description: Coordinates supervisors, coordinators, workers, auditors, advisers and reviewers.
---

# Multi-agent

User orders, including those the supervisor relays, briefs, applicable instructions and the methods they prescribe bind every agent. Each owner decides only what they leave open and changes a method only under the [workflow](../development/workflow.md#prescribed-methods). Every subagent stops after its [final report](worker.md#final-report).

No agent approves another agent's plan, step, commit or stop, and none asks for such approval. Each decides within its brief and carries on. Audits and reviews correct work afterwards.

The scaffold ships [Continuing](continuing.md) to productions. Never edit its text; follow [scaffold prompting](../scaffold-prompting/SKILL.md) if its packaging changes.

| Role | Read |
| --- | --- |
| Supervisor, the main agent | [Relay messages and start agents, and do no work](supervisor.md) |
| Coordinator | [Assign work, verify delivery and push](coordinator.md) |
| Worker: an owner, investigator or one-off agent | [Deliver an outcome, findings or a single task](worker.md) |
| Auditor | [Check the team's work](auditor.md) |
| Adviser | [Investigate stalled work](advice.md) |
| Reviewer | [Challenge the implementation](critique.md) |

[Slots](slots.md) defines which agents count against the user's cap, when to fill a slot and how to count.

## Passing on user orders

Rewrite each user order as a clear instruction for its recipient. Send it only to the agents whose work it changes, each with only the part that concerns it. Never forward the raw conversation.

- Keep the order's intent, scope, conditions, priorities, prohibitions and exceptions. Add none of your own.
- Quote the user's words only where rewording could change the meaning, such as a name, a number or a phrase that allows two readings.
- Mark which parts the user ordered and which come from you or another agent.

---
name: multi-agent
description: Coordinates authorized teams from assignment through delivery.
---

# Multi-agent

Start a team only when the user requests one. Follow the user's current orders, including those relayed by the supervisor.

Give each independent outcome one owner. The owner decides how to deliver it through the full [workflow](../development/workflow.md). Within an assignment, only [stopping](worker.md#stopping) requires supervisor approval.

| Role | Read |
| --- | --- |
| Supervisor | [Assign work, oversee delivery and push](supervisor.md) |
| Worker | [Carry an assignment through verification](worker.md) |
| Auditor | [Inspect the team and report gaps](auditor.md) |
| Adviser | [Investigate a blocker independently](advice.md) |
| Reviewer | [Challenge the completed implementation](critique.md) |

Follow the [shared skill rules](../prompting/structure.md#shared-skills) when editing this skill.

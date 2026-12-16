---
name: multi-agent
description: Coordinates authorized teams from assignment through delivery.
---

# Multi-agent

Start a team only when the user requests one. Follow the user's current orders, including those relayed by the supervisor.

Give each independent outcome one owner. The owner decides how to deliver it through the full [workflow](../development/workflow.md). Within an assignment, only [stopping](subagent.md#stopping) requires supervisor approval.

| Role | Read |
| --- | --- |
| Supervisor | [Assign work, oversee delivery and push](supervisor.md) |
| Subagent | [Carry an assignment through verification](subagent.md) |
| Auditor | [Inspect the team and report gaps](audits.md) |
| Independent adviser or reviewer | [Investigate a blocker or challenge a result](independent-review.md) |

Follow the [shared skill rules](../prompting/structure.md#shared-skills) when editing this skill.

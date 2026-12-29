---
name: issue-campaign
description: Runs discovery rounds and resolves their issues in one pull request per cycle.
---

# Issue campaign

Stay within the authorized phases and topic. Report necessary work beyond the topic immediately.

For an audit alone, report the findings after discovery. Publish and push nothing.

Complete a full campaign when the latest baseline has no findings, every accepted issue is closed, the campaign's branches are deleted and its pull requests are closed.

## Discovery

Run inspection-only [review rounds](../review/SKILL.md#review-rules) over the full scope. Check behavior against the documented API and its callers even when tests pass. Check for duplicates before accepting findings.

Repeat discovery on one baseline until a round accepts no new findings. Then stop accepting findings for that cycle. Restart discovery if the target branch changes.

When authorized, [publish](../pull-request/published-text.md) each accepted issue so a new agent can start from it alone. Include reproduction, root cause, affected and required behavior, acceptance cases with commands, and dependencies.

Drop an issue only as a duplicate, invalid, out of scope or externally blocked, and say so on the issue.

## Pull request

1. Implement every issue of the cycle in dependency order, with its tests.
2. With the first pushed commit, open a draft pull request whose body lists every cycle issue without closing keywords.
3. After each pushed commit, run an [individual self-review](../review/SKILL.md#individual-self-review). On the integrated head, run an [overall self-review](../review/SKILL.md#overall-self-review) while CI runs.
4. Fix the failed checks and review findings under the [workflow](../development/workflow.md#rounds), pre-existing failures included. Repeat on the new head.
5. [Close](../pull-request/published-text.md#closing-issues) each resolved issue.
6. Once one head passes every check and review, [merge](../pull-request/pull-requests.md#merging), delete the topic branch and start the next cycle.

## Handoff

When the user ends a campaign, hand off unfinished work and current checks to the user. Relay the end order to every subagent. Have each [end its work](../multi-agent/worker.md#final-report).

For an audit alone, keep the handoff private. Otherwise, perform only the steps below that the user authorized.

1. Publish one handoff issue locating code, tools and tests. Include baseline results and each open item in order with its verified cause, measurements excluding other causes and next action.
2. Comment on each open issue with its progress and the handoff.
3. State met and unmet criteria in the pull request body. Merge as the user directs.

Keep everything else a fresh session needs in the user's gitignored working record, such as the user's verbatim orders, the roster with thread IDs and every finding in full.

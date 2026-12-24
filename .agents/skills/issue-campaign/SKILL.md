---
name: issue-campaign
description: Runs discovery rounds and resolves their issues in one pull request per cycle.
---

# Issue campaign

Stay within the authorized phases and the campaign's topic. An audit-only request publishes and pushes nothing. Report at once any work that must reach beyond the topic.

Finish when the latest baseline has no findings, every accepted issue is closed, the campaign's branches are deleted and its pull requests are closed.

## Discovery

Run complete rounds over the declared scope under the [review rules](../review/SKILL.md#review-rules), for inspection only. Check behavior against the documented API and its callers even where tests pass. Check each finding for duplicates before accepting it.

Repeat full rounds on one baseline until one yields no accepted finding, then accept no more for the cycle. A target-branch change restarts discovery.

With publication authority, publish each accepted issue under the [published text](../pull-request/published-text.md) rules, written so a fresh agent can start from it alone: the reproduction and root cause, the affected and required behavior, acceptance cases with commands, and dependencies.

Drop an issue only as a duplicate, invalid, out of scope or externally blocked, and say so on the issue.

## Pull request

1. Implement every issue of the cycle in dependency order, with its tests.
2. With the first pushed commit, open a draft pull request whose body lists every cycle issue without closing keywords.
3. After each pushed commit, run an [individual self-review](../review/SKILL.md#individual-self-review). On the integrated head, run an [overall self-review](../review/SKILL.md#overall-self-review) while CI runs.
4. Fix the failed checks and review findings under the [workflow](../development/workflow.md#rounds), pre-existing failures included. Repeat on the new head.
5. [Close](../pull-request/published-text.md#closing-issues) each resolved issue.
6. Once one head passes every check and review, [merge](../pull-request/pull-requests.md#merging), delete the topic branch and start the next cycle.

## Handoff

When the user ends a campaign, hand off unfinished work and its checks as they stand:

1. Relay the end order to every subagent, which then [ends its work](../multi-agent/worker.md#final-report).
2. Publish one handoff issue with where the code, tools and tests are, the baseline results, and each open item in order with its verified cause, the measurements that ruled out others and the next action.
3. Comment on each open issue with its progress and the handoff.
4. State met and unmet criteria in the pull request body. Merge as the user directs.

Keep everything else a fresh session needs in the user's gitignored working record, such as the user's verbatim orders, the roster with thread IDs and every finding in full.

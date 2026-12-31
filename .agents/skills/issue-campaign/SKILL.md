---
name: issue-campaign
description: Guides read-only audits and authorized issue resolution campaigns.
---

# Issue campaign

Stay within the user's topic and phases. Report necessary work beyond the topic immediately. Apply the [publication rules](../pull-request/SKILL.md) to each outward action.

For an audit alone, stop after discovery and report privately. For a request to file issues alone, publish only those issues.

For a full campaign, report completion only when the latest baseline has no findings, every accepted issue and pull request is closed and the campaign's branches are deleted. Identify any pending actions outside the authorization.

## Discovery

Run read-only [review rounds](../review/SKILL.md#review-rules) over the full scope, tracing behavior through the documented API, source, callers and existing results. Check for duplicates and distinguish missing evidence from verified defects.

Repeat discovery on one baseline until a round accepts no new findings, then stop accepting findings for that cycle. Restart discovery if the target branch changes.

After discovery, [publish](../pull-request/published-text.md) only authorized issues. Make each self-contained with reproduction, root cause, affected and required behavior, acceptance cases with commands, and dependencies. Label unverified causes and unrun commands.

Drop an issue only as a duplicate, invalid, out of scope or externally blocked. Report why and comment on the issue only when authorized.

## Pull request

For authorized repairs, implement all accepted fixes in dependency order under the [workflow](../development/workflow.md).

When authorized to close issues, [close each resolved issue](../pull-request/published-text.md#closing-issues) as its fix is committed.

For an authorized pull request, follow the [push rules](../pull-request/pull-requests.md#updating). Open a draft with the first push and list every cycle issue without closing keywords.

Review each [pushed commit](../review/SKILL.md#individual-self-review) and the [integrated head](../review/SKILL.md#overall-self-review). For authorized repairs, fix all in-scope failures and findings, including pre-existing ones, under the [round rules](../development/workflow.md#rounds).

Once one head passes every required check and review, [merge](../pull-request/pull-requests.md#merging) if authorized, delete the topic branch only if authorized and start another cycle only within the commissioned campaign.

## Handoff

When the user ends a campaign, hand off unfinished work and current checks to the user.

On a team, have the supervisor relay the order to active campaign agents and record it for inactive assignments without waking anyone. Collect handoffs by role from active agents, use existing results for stopped agents and follow the [retirement rules](../multi-agent/supervisor.md#agents) within the stop order.

Give available baseline results and list open items in order, distinguishing verified causes from hypotheses and citing measurements that excluded alternatives. Identify untested explanations, missing proof, unrun checks and the next action. Respect the stop order even when verification is incomplete.

For an audit alone, keep the handoff private. Otherwise perform only the authorized steps below.

1. Publish one handoff issue with the findings and locations of relevant code, tools and tests under the [publication limits](../pull-request/published-text.md).
2. Comment on each open issue with its progress and the handoff.
3. State met and unmet criteria in the pull request body and merge as the user directs.

Keep verbatim orders, thread IDs and full private findings out of publications. Record what a fresh session needs in the user's gitignored working record only when authorized to write it.

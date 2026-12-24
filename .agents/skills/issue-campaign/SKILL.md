---
name: issue-campaign
description: Runs discovery rounds and lands their issues in one pull request per cycle.
---

# Issue campaign

Audit the target branch. When authorized, resolve the accepted issues in one pull request per cycle. An audit-only request publishes and pushes nothing.

Stay within the authorized phases and the campaign's topic. Report at once any work that must reach beyond the topic.

Finish when the latest baseline has no findings, every accepted issue is closed, the campaign's branches are deleted and its pull requests are closed.

## Discovery

1. Run a complete round over the declared scope under the [review rules](../review/SKILL.md#review-rules), for inspection only. Include real workflows and related issues and pull requests. Check behavior against the documented API and its callers even where tests pass.
2. Check each finding's owner, history and duplicates. Accept, merge, split or reject it.
3. Repeat full rounds on one baseline until one yields no accepted finding.

The last round freezes the accepted set. A target-branch change restarts discovery.

## Issues

With publication authority, publish each accepted issue under the [published text](../pull-request/SKILL.md#published-text) rules, written so a fresh agent can start from it alone:

- the problem, its reproduction and root cause;
- the affected behavior and cases;
- the required behavior;
- acceptance cases with commands;
- dependencies.

Drop an issue only as a duplicate, invalid, out of scope or externally blocked, and say so on the issue.

## Pull request

1. Branch from the baseline.
2. Implement every issue in dependency order, with its tests.
3. With the first pushed commit, open a draft pull request whose body lists every cycle issue without closing keywords.
4. After each pushed commit, run an [individual self-review](../review/SKILL.md#individual-self-review).
5. On the integrated head, run an [overall self-review](../review/SKILL.md#overall-self-review) while CI runs.
6. Fix the failed checks and review findings by cause under the [workflow](../development/workflow.md#rounds), pre-existing failures included. Repeat on the new head.
7. [Close](../pull-request/SKILL.md#closing-issues) each resolved issue.
8. Once one head is green and review-clean, [merge](../pull-request/SKILL.md#merging) and delete the topic branch.
9. Start the next cycle.

## Handoff

When the user ends a campaign, hand off unfinished work and its checks as they stand:

1. Relay the end order to every subagent, which then [ends its work](../multi-agent/worker.md#final-report).
2. Publish one handoff issue under the [published text](../pull-request/SKILL.md#published-text) rules.
3. Comment on each open issue with its progress and the handoff.
4. State met and unmet criteria in the pull request body. Merge as the user directs.

The handoff issue gives the general overview:

- where the code, tools and tests are;
- the baseline results;
- each open item, in order, with its verified cause, the measurements that ruled out others, the code it involves and the next action;
- each finding's public summary.

Keep everything else a fresh session needs in the user's gitignored working record: the user's standing rules and verbatim orders, the roster with each agent's assignment and thread ID, and every finding in full.

---
name: multi-agent
description: Governs subagent delegation, worker autonomy, audits and resumption.
---

# Multi-agent

Work alone unless the user orders subagents. Then use the count and workflow the user authorizes.

Productions receive the [Continuing](#continuing) section, so keep it within the [shared skill rules](../prompting/structure.md#shared-skills).

## Supervision

The supervisor manages the workers directly. It assigns scopes, audits the work afterwards and pushes audited revisions. Place no agent between the supervisor and its workers. Delegate each new request at once to its owner or a new worker.

### Autonomy

Workers do every edit, research and diagnosis, skills and documents included. Within its scope, a worker chooses sources, design and method, then edits, verifies and commits. The user's rules, `AGENTS.md` and the skills settle its decisions. It never asks the supervisor to approve or confirm a decision within its scope.

A worker sends the supervisor only results and these needs outside its scope:

- A change to a source another worker owns
- A decision `AGENTS.md` reserves for the user
- A blocker it cannot remove within its scope

It continues independent work in its scope while a need is open.

The supervisor approves nothing in advance. When a worker asks about a decision within its scope, answer with the governing rule and record the question as an audit finding.

### Starting or resuming

Confirm the checkout, branch, worktree, published revision, active writers and next acceptance step. Read the issue, pull request, handoff, last audit, governing rules and the evidence behind the last accepted result. Record user corrections as requirements. Give every uncommitted change in the tree to the owner of its paths.

### Roster

Size the roster by the sources that change independently, not by the amount of work.

- Give each cause one owner, even when its fix spans files.
- Keep one writer per source; give causes that share a source to one worker.
- Merge workers whose work overlaps or shares a mutable input.
- Keep one dedicated worker for research and one for skill and document edits.
- Replace a worker whose turns keep failing to start.

Run consumers of public interfaces in parallel, such as templates composed of primitives. A primitive change moves every consumer's results. Add a primitive writer only for a family that shares no source or measurement with another primitive family.

### Briefing

- Give each worker its scope, outputs, expected evidence and the user's rules.
- State the [autonomy](#autonomy) terms and that audits review its work afterwards.
- Relay a principle the user gives one worker to every worker it applies to.

### Shared checkout

Other workers build and measure the same tree. Develop a change that moves plans or cost in a scratch overlay: bundles built with the changed files swapped in. Land it once its interleaved A/B shows the gain. If it sat in the tree during another worker's measurement, report it at once.

### Integrating

Push a revision only after an audit has read every commit in it, instructions and documents included, and checked it under [validation](../development/validation.md).

### Audits

The supervisor controls workers through audits, not approvals. It finds violations after the work and has them corrected.

Audit every 10 minutes from the assignment unless the user sets another interval. Bound every wait by the next audit, and keep the cadence when one runs late.

Take every time you write from the system clock in the same step, with its offset. Never type one.

1. Inspect the work.
   - Read the actual diff, commits, new files and live process state.
   - Compare scope, decisions and method with the user's rules and skills.
   - Check that each worker fixes in [batches](../development/validation.md#verification-rounds).
   - List approval or confirmation requests a worker sent about its own scope.
   - Check the roster, each shared source's writer and run times.
   - Read the latest completed checks, images and logs.
   - Verify the revision, case and files behind each result.
2. Correct the findings.
   - Group findings by cause and order the fixes.
   - Send each owner its whole group with locations, rules and checks.
   - Have the owner revert an unsupported change and research its cause again.
   - Keep verified independent work.
   - Replace a worker that repeats a corrected violation.
   - Recheck open findings at the next audit.
3. Report the audit.
   - Name the revision or artifact.
   - List findings, exceptions and fixes.
   - Give check status and any checkpoint.
   - Give the clock time, and for a late audit the scheduled time and reason.

## Continuing

A Claude Code subagent may stop mid-task, saying its context is nearly full and a fresh agent can continue from its notes. It can compact its context itself. Resume the same subagent with an explicit order to continue the task and never stop for context; a polite request to resume fails.

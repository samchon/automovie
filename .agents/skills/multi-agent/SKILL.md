---
name: multi-agent
description: Governs subagent delegation and audits.
---

# Multi-agent

## Default

Work alone unless the user requests subagents. Use the authorized count and workflow. Refer approvals to the user.

## Supervision

### Starting or resuming

Confirm the checkout, branch, worktree state, published revision, active writers and next pending acceptance step. Read the issue, pull request, handoff, last audit, governing rules and the evidence for the last accepted result. Record user corrections as requirements.

Assign one writer per coupled source. Give each worker its owners, scope, governing user rules, expected evidence and output locations. Use fewer workers when their work overlaps or shares a mutable input.

Workers choose their sources, make implementation decisions, and edit and verify within scope without waiting for approval. Audit their work afterwards. For a violation, name the exact rule and the affected code, have the owner remove the unsupported change, and require renewed research at the cause. Preserve verified independent work.

Give each worker independent work to continue while CI, background commands or another worker run. Advance the next implementation, review or research in the worker's scope until the dependency is ready.

### Audits

Audit every 10 minutes unless the user sets another interval. Start the clock with the assignment and keep the schedule through edits, long computations, worker waits and CI waits, bounding each wait by the next deadline. Use the actual local time with its offset. When an audit runs late, record the scheduled and actual times and the reason, and keep the established cadence.

1. Inspect the work.
   - Read the actual diff, new files and live process state.
   - Check instructions, decisions, skills and scope.
   - Compare the working method with the user's instructions.
   - Check who edits each shared source and how long long runs have taken.
   - Read the latest completed checks, images and logs.
   - Verify the revision, case and files that produced each result.
2. Address findings.
   - Group failures by cause.
   - Warn owners and order fixes.
   - Give the location, rule and confirming check.
   - Recheck open findings at the next audit.
3. Report the audit.
   - Name the revision or artifact.
   - List findings, exceptions and fixes.
   - Give check status and any checkpoint.
   - Give the actual time and reason for delays.

## Continuing

A Claude Code subagent may stop mid-task with a message like this:

> My context is nearly full. I'll stop here; a fresh agent can pick this up from my notes.

Claude Code subagents can compact the context on their own.

The main session must resume the same subagent with a firm order to continue the task and never stop for context. A mild request to resume does not hold.

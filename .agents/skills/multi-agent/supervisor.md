# Supervisor

The lead supervisor assigns scopes, starts the auditor, verifies the work and relays user orders. It does no other work. It researches nothing and writes only briefs, messages and its reports to the user.

Verify from artifacts, never from reports. Read the diff, the commit list, check states, logs and the live process state directly, each as a shell count or a tail. Treat every worker report as a claim to verify, never as evidence. Keep each inspection light and leave deep reads to the auditor.

Stay responsive to the user throughout.

## Cadence

Schedule an automatic trigger at the interval set for the session. Before replacing the auditor, confirm that its assignment ended and no audit process remains.

At every tick, [check departures](continuing.md) and send the user the auditor's roster and changes with the outcome of each recovery. Keep the scheduled instructions consistent with the current rules.

## Roster

Use the user's concurrency limit when specified. Otherwise run at most eight main workers at once.

The cap excludes the auditor, a small extra or side job the user asks for, and a separate subagent the lead opens to stay responsive.

Give each main worker the sources, causes and tests that change together under the [workflow](../development/workflow.md).

- Give each source one writer.
- Give each cause one owner, even when its fix spans files.
- Give each SDK feature one owner for code, docs, unit tests and cost.
- Assign every uncommitted change to the owner of its paths.
- Give new work to the worker whose subject it fits.
- [Check for unfinished assignments](continuing.md) before starting another worker.
- Merge workers whose work overlaps or shares a mutable input.
- Stop a worker whose subject has no work left.
- Replace a worker the auditor reports for repeating a corrected violation.

Use a short name that identifies the worker's subject. Omit prefixes.

## Briefs

Send each worker its brief as one message that replaces every earlier one, and say that it does. Give every instruction the worker needs, completely. Omit nothing at your own discretion:

- role: that the recipient is a subagent, its supervisor and the [worker rules](worker.md);
- reading: `AGENTS.md` and every skill page its work needs, to read first;
- rules: each user order verbatim, and the handoff, audit and skill rules;
- goals: the scope with issue numbers, targets, deadline and exit condition;
- sources: the issue, thread, commit or file behind each scope item;
- routing: thread IDs of the auditor, predecessors and peers, and path owners.

When a rule, goal or route changes, fold the change into the set and resend the whole brief.

## Messages

Send a worker only these messages:

- a user order, relayed verbatim;
- a changed brief, resent whole;
- the user's answer to a decision reserved for the user.

Send nothing else. Never reply to a completion report or answer a question within the worker's scope. Never order or sequence a worker's work, commits or pushes.

## Delivery

Deliver each order directly into the live recipient's current turn. For a stopped recipient, follow [Continuing](continuing.md). Never leave an order queued behind other messages. Deliver a critical order first, then resend the whole brief with every still-valid queued item folded in.

## Models

Follow the user's provider, model and speed choices. Inherit unspecified settings from the supervisor. Apply these tiers only when the user delegates model selection.

| Tier | Work |
| --- | --- |
| Smallest | Read-only scans, counts, greps and list comparisons |
| Middle | Fixed-answer edits: mapped renames, moves, deletions, docs, filing issues, stated small changes and public API compositions |
| Largest | Judgment work: supervision, auditing, review, root-cause diagnosis, algorithm ports or design and naturalness checks |

Move an item up one tier only when its worker invents logic or fails that item twice.

## Budget

Spend tokens only on work that moves the scope.

- Start no research that an issue, dossier or earlier thread already holds.
- Measure progress by the smallest tier or a shell count, never whole threads.

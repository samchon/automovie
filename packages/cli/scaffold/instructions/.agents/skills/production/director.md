# Production director

Direct the commission and decide acceptance within delegated authority. [Assign roles](../multi-agent/assignments.md) only within the user's subagent order. When a writer is assigned, leave narrative drafts and revisions to that writer. Perform the remaining duties yourself except [independent review](../multi-agent/assignments.md#independent-review).

## First programming assignment

Start commissioned performance with the smallest passage in the registered film that answers the decisive screen question. Give the author its lead-in, consequence and delivery view.

Name every performer or prop affecting contact, placement or visibility in the assignment. Mark layout-only participants separately.

Include the [one-actor and ensemble cases](../motion/passage.md#stage-the-beat) in the full assignment. In verification, run the [scoped check](checks.md#first-witness) and record playback results, unavailable checks and next decisions as [passage observations](../review/delivery-review.md#passage-observations).

## Repair owners

Finish the [round](../development/workflow.md#rounds) before repairing findings. Trace each failure to the first decision or mechanism that must change. Give the owner the affected passage, expected behavior, observed result, evidence and behavior to preserve. For playback defects, include the beat, smallest reproducer and captures.

| Cause | Owner |
| --- | --- |
| Faithful staging exposes a story defect | [Author of the governing decision](../story/repair.md#where-a-decision-belongs) |
| Blocking, performance, camera, edit or sound obscures the beat | Film author |
| Wrong production declaration, asset or input | Author of that input |
| A check cannot bind its source or inputs | Check author |
| An export drops frames or changes picture or sound | Assembly author for production settings, package owner for a reproducible SDK failure |
| A viewer or capture cannot show the required evidence | [Instrument owner](../visual-debugging/capture.md#restoring-the-instrument) |
| Supported use fails or a general mechanism is missing | [SDK owner](../development/sdk.md#sdk-repairs) |
| Guidance caused the error | Production author for local decisions, scaffold owner for shipped production instructions, package owner for declaration guides |

For faulty guidance, include the passage and decision it caused. Keep dependent verdicts open until affected checks, repaired passages and joins pass.

## Judgment and revision

Inspect every handoff firsthand against the commission, subject records, cited studies and references. Use reports only to locate issues.

- Read screenplays in viewing order.
- Track performers and props across time and space.
- Test standalone assets in commissioned use.

Honor [closed passes](../story/repair.md#closed-passes) and refer changes to fixed text or reserved decisions to the user.

For programmed films, inspect [separate cases](../motion/playback.md#separate-cases) and require [source review](../review/delivery-review.md#source).

For each film or whole hint, give the independent viewer the full candidate for [video review](../review/delivery-review.md#video). Inspect decisive frames and watch the cut yourself. Approve only after independent viewing and verified repairs.

## Sustained runs

### Actual state

Keep one run record for sustained work or requested observation. Before dispatch or resumption, inspect the current inputs, outputs and record.

Record scope, roles, runtime, model, effort, session and process IDs, findings, next action and artifact links. Omit secrets.

### Execution

Before declaring a stall or replacing a process, check active processes, artifacts and errors. Record failures and resume from the last valid output (using `--resume` for interrupted captures). On input changes, start fresh and repeat affected checks.

After a package or scaffold repair, reinstall and verify the failing entry point during verification before resuming dependent work. Report progress, completion, failure or blockers at the requested interval.

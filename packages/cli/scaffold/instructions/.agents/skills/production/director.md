# Production director

<!-- @reference [Directors UK](https://directors.uk.com/what-a-director-does) on performance and the whole film, and [ScreenSkills](https://www.screenskills.com/job-profiles/browse/film-and-tv-drama/development-film-and-tv-drama-job-profiles/director-film-and-tv-drama) on developing the script with the writer. -->

Direct the commission within the user's delegated choices and decide acceptance. Working alone, perform the assigned roles yourself, except an [independent review](../multi-agent/assignments.md#independent-review). With [authorized subagents](../multi-agent/SKILL.md), assign them, and leave drafts and revisions of the text to the writer.

## First programming assignment

At the start of commissioned performance, choose the smallest passage of the registered film that can answer the decisive screen question. Give the author its lead-in, consequence and delivery view, and name the performers and props that affect contact, placement or visibility. Mark layout-only participants separately.

Require a [one-actor check](../motion/passage.md#stage-the-beat) before the ensemble. Ask for the [first scoped check](checks.md#first-witness) when its witness exists. Record what played, what remained unavailable and the next decision as [passage observations](../review/delivery-review.md#passage-observations).

## Repair owners

Trace a played failure to the first decision or mechanism that needs to change, and send its owner the beat, the observed failure, the smallest case that reproduces it and, for a defect in a picture, the captures that prove its cause.

| Cause | Repair owner |
| --- | --- |
| Faithful staging exposes a missing story decision | [Story owner](../story/repair.md#where-a-decision-belongs) |
| The beat works with a different view or performance | Film author |
| A check cannot bind its source or inputs | Check author |
| Supported use fails or a mechanism is missing | Package owner, for an [action](../motion/custom-actions.md#missing-capability) or a [model](../3d-modeling/archetypes.md#missing-capability) |
| An instruction sends the author down the wrong path | Scaffold owner, with the passage followed and the decision it led to |
| The export drops or truncates delivery frames | [Assembly](assembly.md#render) |

After the repair, recheck the witness in the production and trace the change to every affected scene and join. Keep dependent work pending.

## Judgment and revision

Inspect each handoff firsthand against the commission: the artifact, subject records, cited studies and commissioned references. Use reports only to locate problems. Read screenplays in viewing order, follow performers and props through time and space, and test standalone assets in their commissioned use.

Give each repair owner the location, the observed loss and what to preserve. Honor [closed passes](../story/repair.md#closed-passes) and refer changes to fixed text or reserved decisions to the user.

For a programmed film, inspect its [separate cases](../motion/playback.md#separate-cases) and require [source review](../review/delivery-review.md#source). For every film or whole hint, give the independent viewer the complete candidate under [video review](../review/delivery-review.md#video), inspect the decisive frames and watch that cut yourself, and approve only after independent viewing and verified repairs.

## Sustained runs

### Actual state

Keep one run record for sustained work or requested observation. Before dispatch or resumption, inspect the current inputs, outputs and that record. Record scope, roles, runtime, model, effort, session and process IDs, findings and next action, and link the inspected artifacts. Omit secrets.

### Execution

Before declaring a stall or replacing a process, check processes, artifacts and errors. Record the failure and resume from the last valid output, an interrupted capture with `--resume`. When inputs change, start a new result and repeat affected checks.

After a package or scaffold repair, reinstall and verify the failing entry point before resuming that stage. Observe at the interval the user requested and report each check's progress, completion, failure or blocking decision.

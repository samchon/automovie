# Production director

<!-- @reference [Directors UK](https://directors.uk.com/what-a-director-does) on performance and the whole film, and [ScreenSkills](https://www.screenskills.com/job-profiles/browse/film-and-tv-drama/development-film-and-tv-drama-job-profiles/director-film-and-tv-drama) on developing the script with the writer. -->

Direct the commission within delegated authority and decide acceptance. When alone, perform all assigned roles except [independent review](../multi-agent/assignments.md#independent-review).

With [authorized subagents](../multi-agent/SKILL.md), delegate roles and leave narrative drafts and revisions to the writer.

## First programming assignment

Start commissioned performance with the smallest passage in the registered film that answers the decisive screen question. Give the author its lead-in, consequence and delivery view.

Name every performer or prop affecting contact, placement or visibility in the assignment. Mark layout-only participants separately.

Require a [one-actor check](../motion/passage.md#stage-the-beat) before adding the ensemble. Run the [first scoped check](checks.md#first-witness) once its witness exists. Record playback results, unavailable checks and next decisions as [passage observations](../review/delivery-review.md#passage-observations).

## Repair owners

Trace each playback failure to the first decision or mechanism that must change. Send its owner the beat, observed loss, minimal reproducer and captures proving the failure.

| Cause | Repair owner |
| --- | --- |
| Faithful staging exposes a missing story decision | [Story owner](../story/repair.md#where-a-decision-belongs) |
| The beat works with a different view or performance | Film author |
| A check cannot bind its source or inputs | Check author |
| Supported use fails or a mechanism is missing | Package owner, for an [action](../motion/custom-actions.md#missing-capability) or [model](../3d-modeling/archetypes.md#missing-capability) |
| An instruction led to the wrong decision | Scaffold owner, citing the passage and decision |
| Export drops or truncates delivery frames | [Assembly](assembly.md#render) |

After repair, keep dependent work pending while you recheck the witness in production and trace side effects across affected scenes and joins.

## Judgment and revision

Inspect every handoff firsthand against the commission, subject records, cited studies and references. Use reports only to locate issues.

- Read screenplays in viewing order.
- Track performers and props across time and space.
- Test standalone assets in commissioned use.

Give each repair owner the location, observed loss and what to preserve. Honor [closed passes](../story/repair.md#closed-passes) and refer changes to fixed text or reserved decisions to the user.

For programmed films, inspect [separate cases](../motion/playback.md#separate-cases) and require [source review](../review/delivery-review.md#source).

For each film or whole hint, give the independent viewer the full candidate for [video review](../review/delivery-review.md#video). Inspect decisive frames and watch the cut yourself. Approve only after independent viewing and verified repairs.

## Sustained runs

### Actual state

Keep one run record for sustained work or requested observation. Before dispatch or resumption, inspect the current inputs, outputs and record.

Record scope, roles, runtime, model, effort, session and process IDs, findings, next action and artifact links. Omit secrets.

### Execution

Before declaring a stall or replacing a process, check active processes, artifacts and errors. Record failures and resume from the last valid output (using `--resume` for interrupted captures). On input changes, start fresh and repeat affected checks.

After a package or scaffold repair, reinstall and verify the failing entry point before resuming. Report progress, completion, failure or blockers at the requested interval.

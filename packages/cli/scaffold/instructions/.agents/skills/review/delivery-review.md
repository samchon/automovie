# Delivery review

Inspect the full current output against the [commission](../production/project-context.md). Mark every unavailable check.

## Narrative

- For [direct writing or fixed text](../story/routes.md#who-writes-the-screenplay), verify completeness. Compare fixed text verbatim with the supplied revision. Record handoff without a narrative verdict.
- For narrative passes, use the [closing verdict and revision](../story/routes.md#completion). Verify duration and commissioned references.

## Video

Give the independent viewer only the commission, screenplay, exact delivered cut and decoded frames in a [separate context](../multi-agent/assignments.md#independent-review). Withhold source, test logs, repair notes and passage observations until the viewer records initial findings.

1. Watch the complete cut continuously at 1×, recording audience cues and losses (opening promise, audience knowledge at each choice or reveal, ending payoff and readability of disputed beats).
2. Review [decoded frames](#decoded-frame-review) separately.
3. [Listen](../audio/listening.md) to commissioned sound.
4. Verify commissioned [control channels](../motion/shot.md#preserve-the-cue), [direct render](../video/rendering/preview.md#beauty-checks) or [generated cues](#generated-cue-verification), then [measurements](#measurement-and-comparison).

If 1× playback is unavailable, ask the user or an authorized independent viewer to watch the cut at 1×. Keep the cut pending until both visual reviews, required listening and repairs finish.

### Decoded frame review

Decode the exact candidate under [capture timing](../visual-debugging/capture.md#times). Follow every visible actor, including background cast, in time order on contact sheets and consecutive strips.

Open full-size frames for unclear details. Record frame indices and times for every defect, including subtle unnatural motion or reactions.

### Measurement and comparison

After initial viewing, open the cited studies and verify exported beats, actors, props and contacts in the [delivery camera](../motion/shot.md#frame-the-action) against them.

For pace or attention findings, compare cue-to-outcome timing against the [motion audit findings](../production/checks.md#motion-audit). Isolate faulty movement in a [slow-motion draft](../video/rendering/preview.md#preview-the-cut).

Compare release units and runtime with the commission. Trace shortfalls to action, speech or edit. Flag missing promised events.

Verify the assembled file against its [delivery profile](../production/project-context.md#the-delivery-profile), including decoded picture and audio. Compare revisions at [matching times](../visual-debugging/comparison.md).

Repair every regression unless the user or a director explicitly authorized by the user approves that exception. Record its [scope and authority](../production/project-context.md#authority-and-open-choices).

### Generated cue verification

Trace each required cue and state change from request and selected take through trim, conform and finishing to the decoded cut. Record its location or omission. Check reveals, continuity and sound across affected joins.

## Assets

Compare commissioned [appearance references](../image/canon-references.md) against subject records. Record the views the user accepts.

Test every asset in commissioned use with its promised views and controls. Check 3D assets under [form inspection](../3d-modeling/inspection.md) and audio by [listening](../audio/listening.md).

## Source

Read the full change with callers, inputs, consumers, error paths and tests. Check custom actions, models and their helpers for [disallowed calculations](../development/modules.md#how-the-parts-work-together). Verify that models declare no motion.

- Compare documented behavior against implementation and cited sources, flagging unsupported claims.
- Verify every public option serves a caller and no type admits invalid combinations.
- Trace scene beat citations and choices from screenplay and studies to implementation.
- Test changed and preserved behavior in the actual consumer, tracing poses and joins to supplying actions and overriding layers.

## Acceptance record

Keep one `docs/acceptance/<output>.md` across revisions. For text or standalone assets, record revision, checks, observations and remaining limits. For films or whole motion hints, record these details.

- candidate revision and reviewed scenes, beats, actors, views, contacts and joins
- frame reviewer, cadence, sheets and findings
- 1× viewer or listener and observations
- technical results and judgment of depicted practice
- disputed findings, times, resolutions, open repairs and approved exclusions
- director's decision on that cut

Attribute observations to the viewer or listener and revision. Limit retake or pilot verdicts to the checked interval. Promote only cuts with current whole-film approval. Keep withdrawn decisions as history.

### Passage observations

Open the record at the first passage assignment. State subject, interval, view, source or file, observed frames or seconds, viewing mode, observer and open questions. Separate diagnostic and delivery views.

### First-candidate record

<!-- @reference The `automovie candidate` command help defines the candidate operations and options. -->

When the commission measures the first candidate, open its record at intake with `pnpm run candidate open` (see `pnpm exec automovie candidate --help`). Use one name per output and one `--commission` kind per work kind.

- Mark `independent` for an observational benchmark keeping its own decisions, or `assisted` when anyone outside the user and production agents helped.
- `present` the output on first showing it to the user. Include observation mode, scope, decision, unresolved questions and cost. For multi-file screenplays, present the full reading copy or an ordered path + SHA-256 manifest.
- Record each user `request` as `correction` (defect within [commissioned scope](../production/project-context.md#commissioned-scope)) or `revision` (any other change).
- `complete` it when first-candidate user review ends. Record later candidates only in the acceptance record.

## Repairs

<!-- @reference The `automovie review` command help. -->

Finish review before sending each repair owner the exact passage, time or frame, failed criterion and observed loss.

- Send blocking, performance, camera, edit and sound defects to the film owner.
- Send missing or faulty story decisions exposed by faithful staging to [their owner](../story/repair.md#where-a-decision-belongs).

Mark times on a video with a [verified render report](../production/media-records.md#render-reports) using `pnpm run review --file <video>`. Otherwise record its SHA-256 and decoded frame or timestamp in the acceptance record.

After repair, rerun affected [production checks](../production/checks.md). Check the passage and joins against the screenplay in a [draft preview](../video/rendering/preview.md#preview-the-cut). Inspect the rebuilt cut before approval.

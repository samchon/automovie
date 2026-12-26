# Delivery review

Inspect the complete current output against the [commission](../production/project-context.md), labeling every unavailable check.

## Narrative

For [direct writing or fixed text](../story/routes.md#who-writes-the-screenplay), verify completeness, check fixed text verbatim against the supplied revision and record handoff without a narrative verdict. Where narrative passes apply, use the verdict and revision from [route completion](../story/routes.md#completion), verifying duration and commissioned references.

## Video

Give the independent viewer in a [separate context](../multi-agent/assignments.md#independent-review) only the commission, screenplay, exact delivered cut and decoded frames; withhold source, test logs, repair notes and passage observations until initial findings are recorded.

1. Watch the complete cut continuously at 1×, recording audience cues and losses (opening promise, audience knowledge at each choice or reveal, ending payoff and readability of disputed beats).
2. Review [decoded frames](#decoded-frame-review) separately.
3. [Listen](../audio/listening.md) to commissioned sound.
4. Verify commissioned [control channels](../motion/shot.md#preserve-the-cue), [direct render](../video/rendering/preview.md#beauty-checks) or [generated cues](#generated-cue-verification), then [measurements](#measurement-and-comparison).

If 1× playback is unavailable, request it from the user or delegate; keep the cut pending until both visual reviews, listening and repairs finish.

### Decoded frame review

Decode the exact candidate under [capture timing](../visual-debugging/capture.md#times). Follow every visible actor (including background cast) chronologically on contact sheets and consecutive strips, opening full-size frames for unclear details. Record frame indices, times and every defect, including subtle unnatural motion or reactions.

### Measurement and comparison

After initial viewing, open cited studies and verify exported beats, actors, props and contacts in the [delivery camera](../motion/shot.md#frame-the-action). For pace or attention findings, compare cue-to-outcome timing against [motion audit findings](../production/checks.md#motion-audit) and isolate the faulty movement in a [slow-motion draft](../video/rendering/preview.md#preview-the-cut).

Compare release units and runtime with the commission, tracing shortfalls to action, speech or edit and flagging missing promised events. Verify the assembled file against its [delivery profile](../production/project-context.md#the-delivery-profile) on decoded picture and audio, compare revisions at [matching times](../visual-debugging/comparison.md) and repair regressions unless the owner accepts them.

### Generated cue verification

Trace each required cue and state change from request and selected take through trim, conform and finishing to the decoded cut, recording its location or omission and checking reveal, continuity and sound across affected joins.

## Assets

Compare commissioned [appearance references](../image/canon-references.md) against subject records and record user-accepted views. Test every asset in commissioned use with its promised views and controls: 3D assets under [form inspection](../3d-modeling/inspection.md), audio by [listening](../audio/listening.md).

## Source

Read the full change with callers, inputs, consumers, error paths and tests. Audit custom actions and models (helpers included) for [disallowed calculations](../development/modules.md#how-the-parts-work-together) and models for motion:

- Compare documented behavior against implementation and cited sources, flagging unsupported claims.
- Verify every public option serves a caller and no type admits invalid combinations.
- Trace scene beat citations and choices from screenplay and studies to implementation.
- Test changed and preserved behavior in the actual consumer, tracing poses and joins to supplying actions and overriding layers.

## Acceptance record

Keep one `docs/acceptance/<output>.md` across revisions. For text or standalone assets, record revision, checks, observations and remaining limits. For films or whole motion hints, record:

- candidate revision and reviewed scenes, beats, actors, views, contacts and joins
- frame reviewer, cadence, sheets and findings
- 1× viewer or listener and observations
- technical results and judgment of depicted practice
- disputed findings, times, resolutions, open repairs and approved exclusions
- director's decision on that cut

Attribute every observation to its viewer or listener and inspected revision. Scope retake or pilot verdicts to the checked interval, promote only cuts with current whole-film approval and keep withdrawn decisions as history.

### Passage observations

Open the record on the first passage assignment, stating subject, interval, view, source or file, observed frames or seconds, viewing mode, observer and open questions, separating diagnostic views from the delivery view.

### First-candidate record

<!-- @reference The `automovie candidate` command help defines the candidate operations and options. -->

When the commission measures the first candidate, open its record at intake with `pnpm run candidate open` (see `pnpm exec automovie candidate --help`), one name per output and one `--commission` kind per work kind:

- Mark `independent` for an observational benchmark keeping its own decisions, or `assisted` when anyone outside the user and production agents helped.
- `present` the output when first shown to the user, with observation mode, scope, decision, unresolved questions and cost (for multi-file screenplays, present the full reading copy or an ordered path + SHA-256 manifest).
- Record each user `request` as `correction` (defect within [commissioned scope](../production/project-context.md#commissioned-scope)) or `revision` (any other change).
- `complete` it when first-candidate user review ends; later candidates go only in the acceptance record.

## Repairs

<!-- @reference The `automovie review` command help. -->

Finish review before sending each repair owner the exact passage, time or frame, failed criterion and observed loss. Blocking, performance, camera, edit and sound defects go to the film owner; missing or faulty story decisions exposed by faithful staging go to [their owner](../story/repair.md#where-a-decision-belongs).

Mark times on a video with a [verified render report](../production/media-records.md#render-reports) using `pnpm run review --file <video>`; otherwise record its SHA-256 and decoded frame or timestamp in the acceptance record.

After repair, rerun affected [production checks](../production/checks.md), inspect the passage and joins against the screenplay in a [draft preview](../video/rendering/preview.md#preview-the-cut) and inspect the rebuilt cut before approval.

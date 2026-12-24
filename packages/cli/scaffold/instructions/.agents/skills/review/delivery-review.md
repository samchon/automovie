# Delivery review

Inspect the complete current output against the [commission](../production/project-context.md). Label every check that was unavailable.

## Narrative

For [direct writing or fixed text](../story/routes.md#who-writes-the-screenplay), check completeness, compare fixed text verbatim with the supplied revision and record the handoff without a narrative verdict. Where narrative passes apply, use the verdict and revision recorded at [route completion](../story/routes.md#completion), and check duration and commissioned references.

## Video

Give the independent viewer, in a [separate context](../multi-agent/independent-review.md), only the commission, the screenplay, the exact delivered cut and its decoded frames. Withhold source, test logs, repair notes and passage observations until the first findings are recorded.

1. Watch the complete cut continuously at 1×. Record audience cues and losses: what the opening promises, what the audience knows at each choice or reveal, what the ending delivers and whether each payoff matches its setup. For a disputed beat, say what conveyed its cause and whether the action was readable.
2. Review the [decoded frames](#decoded-frame-review) separately.
3. [Listen](../audio/listening.md) to commissioned sound.
4. Check the commissioned [control channels](../motion/shot.md#preserve-the-cue), [direct render](../video/rendering/preview.md#beauty-checks) or [generated cues](#generated-cue-verification), then the [measurements](#measurement-and-comparison).

If continuous 1× playback is unavailable, request it from the user or their delegate. The cut stays pending until both visual reviews, commissioned listening and repairs are complete.

### Decoded frame review

Decode the exact candidate under the [capture timing rules](../visual-debugging/capture.md#times). Follow every visible actor, background cast included, in presentation order on chronological sheets and consecutive strips, because sparse sheets and downsampled video miss changes in cadence and brief freezes. Open full-size frames for unclear details. Record frame indices, times and every defect, including slight unnatural motion or reactions.

### Measurement and comparison

After the first viewing, open the cited studies and check the exported beats, actors, props and contacts in the [delivery camera](../motion/shot.md#frame-the-action). For a pace or attention finding, time cue to outcome in source and delivery, compare the [acting rhythm findings](../production/checks.md#acting-rhythm-checks) and locate the movement at fault in a [slow-motion draft](../video/rendering/preview.md#preview-the-cut).

Compare each release unit and the running time with the commission. Trace a shortfall to the performed action, recorded speech or edit, and locate any promised event missing from the cut.

Verify the assembled file against its [delivery profile](../production/project-context.md#the-delivery-profile), measuring picture on output frames and sound on decoded audio. Compare revisions at [matching times](../visual-debugging/comparison.md). Repair regressions or obtain the owner's acceptance.

### Generated cue verification

Trace each required cue and state change from the request and selected take through trim, conform and finishing to the decoded cut, and record its location or omission. Check reveal, continuity and commissioned sound on both sides of affected joins.

## Assets

Compare each commissioned [appearance reference](../image/canon-references.md) with its subject record and record which views the user accepted. Test every asset in its commissioned use, with the promised views and controls: a 3D asset under [form inspection](../3d-modeling/inspection.md), audio by [listening](../audio/listening.md).

## Source

Read the whole change with its callers, inputs, consumers, error paths and tests. Search each custom action and model, helpers included, for a [calculation its source may not hold](../development/modules.md#how-the-parts-work-together), and each model for motion.

- Compare each documented behavior with the implementation and the sources it cites, and report any claim without support.
- Check that each public option serves a caller and that no type admits an invalid combination.
- Check each scene's beat citations and stated choices against the screenplay and studies, and follow them to their implementation.
- Test changed and preserved behavior in the actual consumer. Trace displayed poses and joins to their supplying actions and overriding layers.

## Acceptance record

Keep one `docs/acceptance/<output>.md` across revisions. For text or a standalone asset, record the revision, checks, observations and remaining limits. For a film or whole motion hint, record:

- the candidate revision, and the scenes, beats, actors, views, contacts and joins reviewed
- the frame reviewer, cadence, sheets and findings
- the 1× viewer or listener and what they observed
- technical results and the judgment of depicted practice
- disputed findings, times, resolutions and open repairs or approved exclusions
- the director's decision on that cut

Attribute each observation to the person who watched or listened and to the revision they inspected. Limit the verdict of a retake or a pilot to the interval checked, and promote only a cut with current whole-film approval. Retain withdrawn decisions as history.

### Passage observations

Open the record when the director assigns the first passage. Name the subject, interval and view, then the source or file, the frames or seconds observed, the viewing mode, the observer and open questions. Record separately what a diagnostic view and the delivery view establish.

### First-candidate record

<!-- @reference The `automovie candidate` command help defines the candidate operations and options. -->

When the commission asks for a measure of the first candidate, open its record at intake with `pnpm run candidate open`, as `pnpm exec automovie candidate --help` describes, under one name for each output and one `--commission` kind for each kind of work.

- Mark the production `independent` for an observational benchmark that keeps its own decisions, and `assisted` when anyone besides the commissioning user and the production's agents helped.
- `present` the output when the director first shows it to the user, with your observation mode and scope, your decision, unresolved questions and any recorded cost. For a screenplay split into files, present the complete reading copy or a manifest of each scene's path and SHA-256 in reading order.
- Record each user `request` against that candidate as a `correction` for a defect within the [commissioned scope](../production/project-context.md#commissioned-scope) and as a `revision` for any other change.
- `complete` it when the user's review of the first candidate ends. Later candidates belong only in the acceptance record.

## Repairs

<!-- @reference The `automovie review` command help. -->

Finish the review, then group its findings by cause under the [workflow](../development/workflow.md#rounds). Send each repair owner the exact passage, time or frame, the failed criterion and the observed loss. Faults in blocking, performance, camera, editing or sound go to the film owner, a story decision that faithful staging shows missing or faulty to [its owner](../story/repair.md#where-a-decision-belongs).

Mark the time on a video with a [verified render report](../production/media-records.md#render-reports) through `pnpm run review --file <video>`. For a cut without that report, record its SHA-256 and the decoded frame or timestamp in the acceptance record.

After a repair, rerun the affected [production checks](../production/checks.md), inspect the passage and its joins against the screenplay in a [draft preview](../video/rendering/preview.md#preview-the-cut), and inspect the rebuilt cut before approval.

# Delivery review

Inspect the complete current output against the [commission](../production/project-context.md). Use a [separate context](../story/workflow/routes.md#separate-contexts) for independent review. Label unavailable checks.

## Narrative

For [direct writing or fixed text](../story/workflow/routes.md#who-writes-the-screenplay), check completeness and compare fixed text verbatim with the supplied revision. Record the handoff without a narrative verdict.

Where narrative passes apply, check setups, consequences, ending, promises, duration, narrative records and commissioned references.

Use the recorded screenplay revision and narrative verdict under [route completion](../story/workflow/routes.md#completion). For later repairs, follow [closed passes](../story/correction/repair.md#closed-passes). Limit a pilot verdict to its inspected slice.

## Video

Give the independent viewer only the commission, screenplay, exact delivered cut and its decoded frames. Withhold film source, test logs, repair notes and passage observations until the viewer records initial findings.

Watch the complete cut continuously at 1×. Record audience cues and losses. For a disputed beat, identify what conveyed its cause and whether the picture made the action readable.

For a narrative, record in viewing order what the opening promises, what the audience knows at each choice or reveal, and what the ending delivers. Check each payoff against its setup.

Review [decoded frames](#decoded-frame-review) separately. Sparse sheets and downsampled video miss changes in cadence and brief freezes. If continuous 1× playback is unavailable, request it from the user or their delegate. Follow [listening](../audio/listening.md#listening-and-acceptance) for sound. Keep the cut pending until both visual reviews, commissioned listening and repairs are complete.

Check the commissioned [control channels](../motion/shot.md#preserve-the-cue), [direct render](../video/rendering/preview.md#beauty-checks) or generated takes. On routes with narrative passes, check their records after the independent viewing.

### Decoded frame review

Decode the exact candidate under [visual debugging](../visual-debugging/SKILL.md) and the [capture timing rules](../visual-debugging/capture.md#times). Follow every visible actor, including secondary and background cast, in presentation order on chronological sheets and consecutive strips. Open full-size frames for unclear details.

Record frame indices, times, observations and every defect in each window, including slight unnatural motion or reactions.

### Measurement and comparison

Compare source and delivery across scenes and joins. For an AutoMovie render, use the check command's diagnostics and captures. Label sheets in film time.

After recording the first viewing, open cited studies. Check the exported beats, actors, props and contacts in the [delivery camera](../motion/shot.md#frame-the-action). For pace findings, time cue to outcome in source and delivery.

Compare a suspected pace or attention defect with the [acting rhythm findings](../production/checks.md#acting-rhythm-checks). Use a [slow-motion draft](../video/rendering/preview.md#preview-the-cut) to locate the movement causing the defect and record its time in the delivered cut.

Compare each release unit and the assembled running time with the commission. Trace a shortfall to the performed action, recorded speech or edit. Locate any promised event missing from the cut.

Verify the assembled file's [delivery profile](../production/project-context.md#the-delivery-profile), including raster, frame count, presentation times and commissioned audio levels. Measure picture on output frames and sound on decoded audio. Compare revisions at [matching times](../visual-debugging/comparison.md). Keep accepted sheets and measurements under [media records](../production/media-records.md#files). Repair regressions or obtain the owner's acceptance.

### Generated cue verification

Trace required cues and state changes from the request and selected take through trim and conform to the decoded cut. Include cues added in finishing. Record their decoded locations or omissions.

Check reveal, continuity and commissioned sound on both sides of affected joins.

## Assets

Open each commissioned [appearance reference](../image/canon-references.md) from its subject record, compare it with the description and record which views the user accepted.

Test visual assets in the commissioned use, including promised views and controls. For a 3D asset, inspect shape, contact, deformation and movement under [form inspection](../3d-modeling/inspection.md). For audio, follow [listening](../audio/listening.md).

## Acceptance record

Keep one `docs/acceptance/<output>.md` across revisions. For text or a standalone asset, record the revision, checks, observations and remaining limits. For a film or whole motion hint, include the following.

- Candidate revision, scenes, beats, actors, views, contacts and joins reviewed
- Frame reviewer, cadence, sheets and findings
- 1× viewer or listener and observations
- Technical results and judgment of depicted practice
- Disputed findings, times, resolutions and open repairs or approved exclusions
- The director's decision on that cut

At handoff, follow the [required executable checks](../production/checks.md#handoff).

Limit retake verdicts to the interval checked. Promote only a cut with current whole-film approval. Retain withdrawn decisions as history. Keep observations with the revision inspected.

### Passage observations

Open the acceptance record when the director assigns the first passage. Name the subject or candidate, intended interval and view. After capture or playback, add the source or file, observed frames or seconds, viewing mode, observer and open questions. Record the extent of planned and observed coverage.

Record what the diagnostic view establishes and what the delivery view shows separately.

### First-candidate record

<!-- @reference The `automovie candidate` command help defines the candidate operations and options. -->

When measuring the first candidate, run `pnpm run candidate open --output <name> --commission <kind> --production <mode>` at intake to create `docs/acceptance/<name>.candidate.json`. Use `pnpm run candidate <operation> --output <name>` with the same name for each later operation. Omitting the operation prints usage and fails. The commission's `<kind>` is a name of your own, with 1 to 64 letters, digits and hyphens, such as `motion-hint` or `sound-mix`. Use one name for one kind of work, because rates are kept for each name.

Mark the production `independent` for an observational benchmark that keeps its own decisions. Mark it `assisted` when anyone besides the commissioning user and the production's agents helped.

Use `present` when the director first presents the output to the user. Give the delivered file or render report, your observation mode, the observed scope, your decision, each unresolved question and any recorded cost.

For a screenplay split into scene files, give `--file` the complete reading copy or a fixed manifest of the presented revision. List each scene's path and SHA-256 in reading order in the manifest.

Use `request` for each user request against that candidate, with its review mark when one exists. Give it `--type correction` for an actionable defect within the [commissioned scope](../production/project-context.md#commissioned-scope) and `--type revision` for any other change. Run `complete` when the user's review of the first candidate ends. Keep later candidates in the acceptance record and its marks.

## Repairs

<!-- @reference The `automovie review` command help. -->

Send the repair owner the exact passage, time or frame, failed criterion and observed loss. For a staged retake, rerun the affected [production checks](../production/checks.md) and inspect the passage and its joins with a [draft preview](../video/rendering/preview.md#preview-the-cut) before rendering the revised cut.

When you review the live inspector with `pnpm run review --url <address>` and it stops because its page reported nothing for too long, raise `--timeout-ms <ms>`. The option limits the page's longest silence, not the whole time it works.

With a [verified render report](../production/media-records.md#render-reports) beside the video, confirm the report names that video. Mark it with `pnpm run review --file <video> --at <seconds> --note <text>`. Preserve the marked artifact and reopen with `pnpm run review --mark <review.json>`. To rebind, add `--file <video> --at <seconds>` for a known time in the current file.

For a cut without that report, record the video's SHA-256 and decoded frame or timestamp in the acceptance record.

Send faults in blocking, performance, camera, editing or sound to the film owner. If faithful staging exposes a missing or faulty story decision, follow [concretization](../story/correction/repair.md#concretization).

Replay the repair and its joins against the screenplay. Inspect the rebuilt cut before approval.

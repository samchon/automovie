# Generation

Before short screenplay acceptance, limit [requests](requests.md) to the shortest trial needed to test each uncertain essential cue in a commissioned performance. Respect the authorized budget, media rights and submission permissions.

## Requests

### First path

For an unproven cue, try the planned inputs on one representative request within the authorized budget. Decode the take and compare cue, identity and action. For native sound, [listen](../../audio/listening.md#listening-and-acceptance) with picture.

Correct source, input or model failures before preparing further requests. Reuse a trial take only after checking it against the accepted screenplay and reviewed hint and passing [adoption checks](#inspection-and-choice).

### Submission

Check the [request record](requests.md#record) and [prompt](prompts.md#pre-submission-check). Supply missing cues at the source or through a supported input. Record exact input bytes and source revision under [media records](../../production/media-records.md).

Check content policy, refusal billing and account limits. Describe scripted movement and impact. Refer refused beats to the user for an allowed alternative.

Submit through the adopted connector, CLI or API within cost and quality limits. Check the existing job before retrying. Keep downloaded originals separate.

## Takes

### Inspection and choice

<!-- @reference [fal's clay-render case study](https://blog.fal.ai/from-clay-3d-render-to-a-real-action-short-a-3d-to-ai-pipeline-with-total-control/) describes correcting the framing in the source camera. -->

Stay within the recorded take limit. Stop a batch on repeated failure from a shared input or setting. Inspect promoted drafts before adoption.

Compare matched hint and take frames for contacts, outcomes, identity, placement, camera and motion. Before adoption, decode the intended interval under [capture timing](../../visual-debugging/capture.md#times) and watch continuously. Obtain missing [listening](../../audio/listening.md#listening-and-acceptance) or playback observations from the designated reviewer.

| Flaw | Repair |
| --- | --- |
| Lost action, identity or causality | Fix source, request or selection |
| Isolated flaw in an otherwise acceptable take | Try [partial repair](finishing.md#partial-repair) |
| Repeated framing loss | Compare hint, request and take. Correct the [source camera](../../motion/shot.md#frame-the-action) if the hint loses framing |
| Motion or camera drift in the take | Revise inputs, shorten the interval or adjust a supported control for that cue |

### Placement in time

<!-- @reference The [FFmpeg filter guide](https://ffmpeg.org/ffmpeg-filters.html) covers trim, setpts and fps. -->

Place takes by decoded timestamps and time base. Distinguish trims, retimes and rebases. Check that aligned picture and sound retain required material.

If an extension returns its input joined to new footage, place only the new footage. Measure every edit. Recheck new takes, trims and speed changes against their neighbors.

Choose in and out frames from consecutive frames and [record](../../production/media-records.md#records) them within the available range.

## Handoff

[Finish](finishing.md) the takes and recheck altered intervals and joins. Hand timing, source relationships and limits to assembly.

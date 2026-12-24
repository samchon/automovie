# Generation

Stay within the authorized budget, take limit, media rights and submission permissions.

## First path

For a required cue the endpoint has yet to demonstrate, try the planned inputs on one representative [request](requests.md). Decode the take and compare cue, identity and action, and [listen](../../audio/listening.md) to native sound with picture. Correct source, input or model failures before preparing further requests. Adopt a trial take only through the checks below.

## Submission

Run the [pre-submission check](prompts.md#pre-submission-check), and record exact input bytes and source revision. Check content policy, refusal billing and account limits. Describe scripted movement and impact, and refer refused beats to the user for an allowed alternative.

Check the existing job before retrying. Keep downloaded originals separate.

## Inspection and choice

<!-- @reference [fal's clay-render case study](https://blog.fal.ai/from-clay-3d-render-to-a-real-action-short-a-3d-to-ai-pipeline-with-total-control/) describes correcting the framing in the source camera. -->

Stop a batch on repeated failure from a shared input or setting.

Compare matched hint and take frames for contacts, outcomes, identity, placement, camera and motion, including crops, zooms and recentering. Before adoption, decode the intended interval under [capture timing](../../visual-debugging/capture.md#times), watch it continuously and obtain missing listening or playback observations from the designated reviewer.

[Prove the cause](../../visual-debugging/correction-rounds.md#proving-causes) of a repeated flaw by changing one input of the request at a time. Keep the seed, or repeat the pair within the budget when the endpoint accepts none.

| Flaw | Repair |
| --- | --- |
| Lost action, identity or causality | Fix source, request or selection |
| Isolated flaw in an otherwise acceptable take | Try [partial repair](finishing.md#partial-repair) |
| Repeated framing loss | Compare hint, request and take. Correct the [source camera](../../motion/shot.md#frame-the-action) if the hint loses framing |
| Motion or camera drift in the take | Revise inputs, shorten the interval or adjust a supported control for that cue |

## Placement in time

<!-- @reference The [FFmpeg filter guide](https://ffmpeg.org/ffmpeg-filters.html) covers trim, setpts and fps. -->

Place takes by decoded timestamps and time base, and distinguish trims, retimes and rebases. If an extension returns its input joined to new footage, place only the new footage. Choose in and out frames from consecutive frames and record them. Recheck new takes, trims and speed changes against their neighbors, with picture and sound aligned.

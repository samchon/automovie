# Generation

Stay within authorized budget, take limits, media rights and submission permissions.

## First path

For any undemonstrated cue, test planned inputs on one representative [request](requests.md), decode and verify cue, identity and action and [listen](../../audio/listening.md) to native sound with picture. Fix source, input or model failures before preparing further requests, adopting a trial take only via the checks below.

## Submission

Run the [pre-submission check](prompts.md#pre-submission-check), log exact input bytes and source revision, verify content policy, refusal billing and account limits (referring refused beats to the user for an allowed alternative), and check existing jobs before retrying.

## Inspection and choice

<!-- @reference [fal's clay-render case study](https://blog.fal.ai/from-clay-3d-render-to-a-real-action-short-a-3d-to-ai-pipeline-with-total-control/) describes correcting the framing in the source camera. -->

Halt a batch on repeated failure from a shared input or setting. Compare matched hint and take frames for contacts, outcomes, identity, placement, camera and motion (including crops, zooms and recentering). Before adoption, decode under [capture timing](../../visual-debugging/capture.md#times), watch continuously and collect any missing listening or playback observations from the designated reviewer. [Prove causes](../../visual-debugging/correction-rounds.md#proving-causes) of repeated flaws on the same seed (or repeated pairs within budget when unseeded):

| Flaw | Repair |
| --- | --- |
| Lost action, identity or causality | Fix source, request or take selection |
| Isolated flaw in an otherwise usable take | Try [partial repair](finishing.md#partial-repair) |
| Repeated framing loss | Fix the [source camera](../../motion/shot.md#frame-the-action) if the hint loses framing |
| Motion or camera drift | Revise inputs, shorten interval or adjust a supported control |

## Placement in time

Place takes by decoded timestamps and time base, distinguishing trims, retimes and rebases (placing only new footage from extensions that prepend input). Select and record in/out frames from consecutive frames, and recheck trims and speed changes against neighbors with picture and sound synced.

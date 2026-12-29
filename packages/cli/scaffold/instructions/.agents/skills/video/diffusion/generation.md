# Generation

Stay within authorized budget, take limits, media rights and submission permissions.

## First path

Test each unproven cue on one representative [request](requests.md) with the planned inputs. Decode the result and verify cue, identity and action. [Listen](../../audio/listening.md) to native sound with picture.

Fix source, input or model failures before preparing more requests. Apply the same [adoption checks](#inspection-and-choice) to trial takes.

## Submission

1. Run the [pre-submission check](prompts.md#pre-submission-check).
2. Log exact input bytes and source revision.
3. Verify content policy, refusal billing and account limits.

For refused beats, ask the user for an allowed alternative. Check existing jobs before retrying.

## Inspection and choice

<!-- @reference [fal's clay-render case study](https://blog.fal.ai/from-clay-3d-render-to-a-real-action-short-a-3d-to-ai-pipeline-with-total-control/) describes correcting the framing in the source camera. -->

Halt a batch on repeated failure from a shared input or setting. Compare matched hint and take frames for contacts, outcomes, identity, placement, camera and motion (including crops, zooms and recentering).

Before adoption, decode under [capture timing](../../visual-debugging/capture.md#times) and watch continuously. Obtain any missing listening or playback observations from the designated reviewer before accepting the take.

[Prove causes](../../visual-debugging/correction-rounds.md#proving-causes) of repeated flaws with the same seed or, if unseeded, repeated pairs within budget.

| Flaw | Repair |
| --- | --- |
| Lost action, identity or causality | Fix source, request or take selection |
| Isolated flaw in an otherwise usable take | Try [partial repair](finishing.md#partial-repair) |
| Repeated framing loss | Fix the [source camera](../../motion/shot.md#frame-the-action) if the hint loses framing |
| Motion or camera drift | Revise inputs, shorten interval or adjust a supported control |

## Placement in time

Place takes by decoded timestamps and time base. Distinguish trims, retimes and rebases. Use only new footage when extensions prepend input.

Inspect consecutive frames to choose and record the in and out frames. Recheck trims and speed changes against neighboring takes with picture and sound synchronized.

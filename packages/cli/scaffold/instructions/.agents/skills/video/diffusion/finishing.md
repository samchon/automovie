# Finishing

Keep derivatives beside originals under [media records](../../production/media-records.md#records).

## Partial repair

Repair locally only when you can check boundaries, continuity and unaffected cues. Retake on failure.

- Regenerate a time range and retain the rest.
- Regenerate a masked region across its frames.
- Specify what changes and what must persist in an edit prompt.
- Resynchronize the face to accepted dialogue with a [dubbing model](models.md#speech-and-motion-transfer), then recheck identity, camera, resolution and contacts.

Compare untouched frames at matched times and step through the repair boundaries, because re-encoding can affect both.

## Seams

[Compare](../../visual-debugging/comparison.md) consecutive frames on both sides of every join, and again after a repair.

## Upscaling

Upscale the selected take only if the approved delivery size requires it. Verify identity on stills after generative upscaling.

## Frame-rate conform

Generate at native rate, and conform each take to the delivery profile with the method recorded in project context.

| Method | Cost |
| --- | --- |
| Interpolation | Invents contact frames. Check consecutive frames there |
| Speed change | Alters duration and can shift audio pitch |
| Duplicated or dropped frames | Can cause judder |

## Take matching

Read take color tags, assign each take's input space to the film's one working color space before grading, preserve tags across encoding and account for SDR clipping.

Grade neighboring takes to match. Repair or retake if grading cannot correct lighting or recover a clipped cue.

## Compositing

If a take fails to carry required text or graphics, composite the clean render. For surface graphics, use the render command's `graphics` pass, frame for frame through transitions, with the alpha convention in its `record.json`. For raised lettering, use the beauty pass and its node's mask.

For a commissioned 3D element over a generated take, render that layer with `--background transparent` (with `--passes` when guides are needed; each guide keeps in alpha where it drew something) and use the files its [render report](../../production/media-records.md#render-reports) matches.

## Provenance and disclosure

Preserve signed originals and required markers and include them at handoff. Record the release's required disclosures in the [delivery profile](../../production/project-context.md#the-delivery-profile), and ask the user when the release destination remains open.

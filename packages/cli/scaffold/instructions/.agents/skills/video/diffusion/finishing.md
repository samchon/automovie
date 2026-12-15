# Finishing

Before assembly, repair flaws, conform formats and match neighboring takes as needed. Keep derivatives beside originals under [media records](../../production/media-records.md#records). Follow [film sound](../../audio/film-sound.md) for sound.

## Finishing steps

### Partial repair

Repair locally only when you can check boundaries, continuity and unaffected cues. Retake on failure.

- Regenerate a time range and retain the rest.
- Regenerate a masked region across its frames.
- Specify what changes and what must persist in an edit prompt.
- Resynchronize the face to accepted dialogue with a [dubbing model](models.md#other-roles).

After dubbing, recheck identity, camera, resolution and contacts.

Compare untouched frames at matched times and step through the repair boundaries. Re-encoding can affect both.

### Upscaling

Upscale the selected take if the approved delivery size requires it. Verify identity on stills after generative upscaling.

### Frame-rate conform

Generate at native rate. Conform each take to the delivery profile with the method recorded in project context.

| Method | Cost |
| --- | --- |
| Interpolation | Invents contact frames. Check consecutive frames there |
| Speed change | Alters duration and can shift audio pitch |
| Duplicated or dropped frames | Can cause judder |

### Take matching

Read take color tags. Record one working color space in project context and assign each take's input space before grading. Preserve tags across encoding and account for SDR clipping.

Grade neighboring takes to match. Repair or retake if grading cannot correct lighting or recover a clipped cue. Share grain when it suits the look.

## Compositing

If a take fails to carry required text or graphics, composite the clean render. For surface graphics, use the render command's `graphics` pass with the alpha convention in its `record.json`. For raised lettering, use the beauty pass and its node's mask.

Composite `graphics` frame for frame through transitions.

For a commissioned 3D element over a generated take, render that layer with `--background transparent`. Use the matched files from the [render report check](../../production/media-records.md#render-reports).

## Provenance and disclosure

Record credentials and watermarks under [media records](../../production/media-records.md#records). Preserve signed originals and required markers and include them at handoff.

Confirm the release's required disclosures and record them in the [delivery profile](../../production/project-context.md#the-delivery-profile). Ask the user when the release destination or reserved choices remain open.

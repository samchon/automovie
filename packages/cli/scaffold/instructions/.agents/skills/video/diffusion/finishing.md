# Finishing

Keep derivatives beside originals under [media records](../../production/media-records.md#records).

## Partial repair

Choose a local repair only if you can verify boundaries, continuity and unaffected cues. Retake if verification fails.

- Regenerate a time range or masked region across frames.
- State what changes and what persists in edit prompts.
- Resync faces to accepted dialogue with a [dubbing model](models.md#speech-and-motion-transfer), then recheck identity, camera, resolution and contacts.

Re-encoding can affect untouched frames and repair boundaries. Compare untouched frames at matched times and step across each boundary.

## Seams

[Compare](../../visual-debugging/comparison.md) consecutive frames on both sides of every join, and again after any repair.

## Upscaling

Upscale the selected take only to reach approved delivery size. Check identity on stills after generative upscaling.

## Frame-rate conform

Generate at native rate. Conform to the delivery profile by the method in project context.

| Method | Cost |
| --- | --- |
| Interpolation | Invents contact frames. Inspect consecutive frames at contact |
| Speed change | Alters duration and can shift audio pitch |
| Duplicated or dropped frames | Can introduce judder |

## Take matching

Read color tags and convert all takes to one working color space before grading. Preserve tags across encoding and account for SDR clipping.

Grade adjacent takes to match. Repair or retake if grading cannot fix lighting or clipped cues.

## Compositing

Composite missing required text or graphics from the clean render.

- For surface graphics, use the `graphics` pass with the `record.json` alpha convention, frame for frame through transitions.
- For raised lettering, use the beauty pass and node mask.

For commissioned 3D elements over generated takes, render with `--background transparent` (with `--passes` for guides, whose alpha marks drawn regions) and match files via the [render report](../../production/media-records.md#render-reports).

## Provenance and disclosure

Preserve signed originals and required markers through handoff. Record disclosures in the [delivery profile](../../production/project-context.md#the-delivery-profile). Ask the user if the release destination is open.

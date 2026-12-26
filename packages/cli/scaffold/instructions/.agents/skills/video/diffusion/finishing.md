# Finishing

Keep derivatives beside originals under [media records](../../production/media-records.md#records).

## Partial repair

Repair locally only when boundaries, continuity and unaffected cues can be verified; retake on failure:

- Regenerate a time range or masked region across frames.
- State what changes and what persists in edit prompts.
- Resync faces to accepted dialogue with a [dubbing model](models.md#speech-and-motion-transfer), then recheck identity, camera, resolution and contacts.

Compare untouched frames at matched times and step across repair boundaries, because re-encoding affects both.

## Seams

[Compare](../../visual-debugging/comparison.md) consecutive frames on both sides of every join, and again after any repair.

## Upscaling

Upscale the selected take only to meet the approved delivery size, verifying identity on stills after generative upscaling.

## Frame-rate conform

Generate at native rate and conform to the delivery profile using the method recorded in project context:

| Method | Cost |
| --- | --- |
| Interpolation | Invents contact frames; inspect consecutive contact frames |
| Speed change | Alters duration and can shift audio pitch |
| Duplicated or dropped frames | Can introduce judder |

## Take matching

Read take color tags, convert each take into the film's single working color space before grading, preserve tags across encoding and account for SDR clipping. Grade adjacent takes to match; repair or retake if grading cannot fix lighting or clipped cues.

## Compositing

When a take drops required text or graphics, composite the clean render: `graphics` pass with `record.json` alpha convention for surface graphics (frame for frame through transitions), or beauty pass plus node mask for raised lettering.

For commissioned 3D elements over generated takes, render with `--background transparent` (with `--passes` for guides, whose alpha marks drawn regions) and match files via the [render report](../../production/media-records.md#render-reports).

## Provenance and disclosure

Preserve signed originals and required markers through handoff, record release disclosures in the [delivery profile](../../production/project-context.md#the-delivery-profile) and ask the user when release destination stays open.

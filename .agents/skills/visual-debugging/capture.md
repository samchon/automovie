# Capture

One capture holds the stills, contact sheets and record of one plan.

## Restoring the instrument

Restore the instrument before other work. Verify required subjects, the displayed artifact, controls, seeking, playback and capture through the affected consumer. Leave running every process another owner started.

Fix a broken or missing capability, such as a needed view, pass or selection, at its owner, so every consumer of the instrument gains it. Reconnect and verify the consumer, or report an ownership block.

## Plan

Choose the questions the stills must answer. Plan one cell per required subject, time or pose, view and [pass](passes.md). Gather all evidence for the round in one run.

## Conditions

Capture the actual consumer at the current revision. Record assets, input, time or pose, resolved camera, light, pass, size, renderer and detail settings, and tie assets, light and detail to the revision.

Judge pose, contacts, form, staging and silhouette in clay, with material detail off under the scene's lights. Judge materials, lighting, shadows and textures in the beauty pass of the delivery renderer.

A result holds only for the subjects, views, times and states its capture covered.

## Cells

### Subject

Select the coverage the questions need:

- the whole, as a viewer first meets it;
- each unit alone;
- each unit with the neighbors it touches or shares a boundary with;
- each stage of a staged build-up, with the parts not yet built hidden;
- each defect's region.

Select by the subject's own group and part names. Keep enough reference or surrounding geometry visible to judge placement and depth. Confirm the selection in the capture record.

### Views

Name each view by direction, distance or scale and target, or use the delivery camera. Add angles to expose occlusions and a second view to tell shape from foreshortening.

Frame a close-up from outside the subject. Reuse its resolved camera in later [comparisons](comparison.md#matched-cells).

### Times

Diagnose on chronological sheets at 5 frames per second across the scene. Raise the rate to 10 frames per second for closer inspection.

For final review, review the exact cut in contiguous windows of up to 10 seconds. Include the first and last frames and decode rendered files.

- Inspect at least 10 distinct frames per second, at most 0.1 seconds apart. Plan the frames with `automovie capture --review-rate <n>[/<d>] --review-frames <first>:<last> [--decisive <a>:<b>,...]`.
- In diagnosis and final review, inspect every native frame, with adjacent frames, through decisive moves, contacts, cuts and joins.
- Match source and delivery times. Record windows and frame indices.

Judge pace in continuous 1× playback, separate from the stills.

## Stills and sheets

Read contact sheets with labeled cells, and open full-size stills or crops for detail that decides a finding.

Keep each sheet within the reading model's documented image limits, with enough pixels per cell to see the deciding detail, and split it otherwise.

Where a pixel's owner is in doubt, ask the capture what lies under it instead of guessing from color.

Mark missing cells with their cause and leave them unverified.

## Rounds

Save each capture and record under its round or revision. Recapture any unfinished round.

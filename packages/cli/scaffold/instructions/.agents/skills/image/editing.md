# Editing and finishing

Edit a copy of the accepted image. Record the original as input and preserve its content credentials.

## Instruction edits

Apply each inspection's edits in one [round](../development/workflow.md#rounds). Name the base, the change and which traits, pose, framing and lighting to preserve.

Restore frozen references if detail drifts.

## Masks and markup

1. Identify the input the mask or markup addresses and the mask values that mark the editable region.
2. Check for unintended changes outside it, including lighting and reflections.
3. If surrounding pixels must stay identical, composite the approved change over the original. Check the seam and compare the preserved pixels.

## Upscaling

Use faithful upscaling, never creative, for canon images, shot frames and turnarounds. [Overlay](../visual-debugging/comparison.md#reading-the-difference) each enlarged shot frame on its render again.

## Transparency

Use the documented transparency mode and an alpha-capable format. Check the decoded alpha after generation and each edit.

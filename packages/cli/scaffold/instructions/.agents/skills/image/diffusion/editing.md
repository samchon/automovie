# Editing

Edit a copy of the accepted image. Preserve everything outside the requested change.

## Instruction edits

<!-- @reference [FreqEdit](https://arxiv.org/abs/2512.01755) examines detail lost over successive image edits. -->

Make the edits from one inspection as one [round](../../development/workflow.md#rounds). Name the base, target and change. Specify which traits, pose, framing and lighting must survive. Inspect the whole result before another round. Restore frozen references if detail drifts.

> Use image 1 as the base. Replace only the apron with the ochre canvas apron from image 2. Keep the face, the counter covering both wrists and the direction of the window light.

## Masks and markup

<!-- @reference [GPT Image masked and markup edits](https://developers.openai.com/api/docs/guides/image-generation#edit-images) and [FLUX bounding-box edits](https://docs.bfl.ml/flux_3/flux3_image_layout.md#edit-with-bboxes) illustrate regional controls that can affect surrounding pixels. -->

Check which input the mask or markup addresses and which mask values mark the editable region. Align any crop, resize and feathering to the base. Inspect the area outside the region for unintended changes, including lighting and reflections.

## Compositing back

Where surrounding pixels must stay identical, composite the approved change over the original. Check the seam and compare the preserved pixels.

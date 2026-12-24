# Image prompting

Use the [endpoint's](models.md) syntax for input roles and exclusions, and its fields for size and aspect. Words describe framing and look. Required geometry or occlusion needs [render control](render-control.md). To exclude something, describe what is there instead, or use the endpoint's negative field.

## Input images

<!-- @reference [FLUX image editing](https://docs.bfl.ml/flux_3/flux3_image_layout.md) distinguishes the base, ordered references and box constraints. The [Scenario image editing skill](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-image-editing/SKILL.md) separates prompt-driven edits from tools that read settings. -->

Label each input as the endpoint expects, in its documented order, with its subject and role, such as identity, wardrobe, palette or geometry. The first image may select the edit base, mask target or output aspect. If a reference competes with the shot, choose a better view or narrow what it supplies.

> Use image 1 for framing and pose. Keep the counter in front of the potter's hands. Use image 2 for her face and ochre apron. Keep the potter in focus and the shelves soft.

## Consistency

Repeat each subject's defining appearance from its record in every prompt, and generate related views as a set when supported. If a face, prop or wardrobe drifts, correct the input assignment or restore an accepted reference before changing words.

Consider a compatible character LoRA when references repeatedly fail to preserve a recurring character. Train on frozen canon and accepted images across poses, angles, lighting and shot sizes, and stop before samples merely copy the training images. Freeze the accepted weights and record the training images.

## Lettering

Quote exact lettering and specify its position and typeface. Read the result at delivery size. Composite fixed lettering if the generator cannot preserve it.

## Rewriting and grounding

When wording or visible facts are fixed, disable optional rewriting or grounding that can change them. If either is used, keep the revised prompt and grounding sources when exposed.

# Image prompting

Use the [endpoint's](models.md) syntax for input roles and exclusions, and its fields for size and aspect.

## Structure

<!-- @reference [GPT Image prompting](https://developers.openai.com/api/docs/guides/image-prompting) and [FLUX text to image](https://docs.bfl.ml/flux_3/flux3_image_generate.md) show subject, framing and lighting in generation prompts. -->

Name the image's use and subject. Describe framing, overlaps and what should draw the eye first. Specify distinctive materials, palette and light. Shot size, angle or focus describes the view; required geometry or occlusion needs [render control](render-control.md).

Describe the visible alternative for an exclusion, or use a negative-prompt field where the endpoint has one.

## Input images

<!-- @reference [FLUX image editing](https://docs.bfl.ml/flux_3/flux3_image_layout.md) distinguishes the base, ordered references and box constraints. The [Scenario image editing skill](https://github.com/scenario-labs/skills/blob/0a105d211a153584e697583b1f33d3562bcd6ab9/skills/scenario-image-editing/SKILL.md) separates prompt-driven edits from tools that read settings. -->

Label each input as the endpoint expects, in its documented order, with its subject and role, such as identity, wardrobe, palette or geometry. The first image may select the edit base, mask target or output aspect. If a reference competes with the shot, choose a better view or narrow what it supplies.

> Use image 1 for framing and pose. Keep the counter in front of the potter's hands. Use image 2 for her face and ochre apron. Keep the potter in focus and the shelves soft.

## Consistency

Repeat each subject's defining appearance from its record in every prompt, and generate related views as a set when supported. If a face, prop or wardrobe drifts, correct the input assignment or restore an accepted reference. Match an adapter's strength, masks and controls to its role, and bind each subject to its own region where supported.

Consider a compatible character LoRA when references repeatedly fail to preserve a recurring character. Train on frozen canon and accepted images across poses, angles, lighting and shot sizes, under the checkpoint's training guide. Compare samples for identity and variation, and stop before they merely copy the training images. Freeze the accepted weights and record the training images.

## Lettering

Quote exact lettering and specify its position, typeface and permitted surrounding text. Read the resulting text at delivery size. Composite fixed lettering if the generator cannot preserve it.

## Rewriting and grounding

When wording or visible facts are fixed, disable optional rewriting or grounding that can change them. If either is used, retain the revised prompt and grounding sources when exposed, and record what the endpoint leaves unobservable.

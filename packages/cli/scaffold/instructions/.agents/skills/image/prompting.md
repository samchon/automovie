# Image prompting

Follow the [endpoint](models.md) syntax for input roles and exclusions. Set size and aspect ratio in fields. Describe framing and look in words.

- Use [render control](render-control.md) for required geometry or occlusion.
- Describe the desired result positively or put exclusions in the endpoint's negative prompt field.

## Input images

<!-- @reference [FLUX image editing](https://docs.bfl.ml/flux_3/flux3_image_layout.md) distinguishes the base, ordered references and box constraints. [scenario-labs/skills](https://github.com/scenario-labs/skills): image editing separates prompt-driven edits from tools that read settings. -->

Label each input in documented order with its subject and role (identity, wardrobe, palette, geometry). The first image may set the edit base, mask target or aspect. Replace or narrow any reference competing with the shot.

## Consistency

Repeat each subject's defining traits from its record in every prompt. Generate related views together when supported. Correct input roles or restore frozen references to fix drift.

For repeated reference drift, consider a character LoRA. Train on frozen canon and accepted images across poses, angles, light and shot sizes. Stop before overfitting, freeze weights and log training images.

## Lettering

Quote the exact text and specify position and typeface. Check legibility at delivery size. Composite fixed lettering if generation alters it.

## Rewriting and grounding

Disable optional prompt rewriting or web grounding when wording or visible facts are fixed. Otherwise record revised prompts and grounding sources when exposed.

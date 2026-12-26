# Image prompting

Use the [endpoint's](models.md) syntax for input roles and exclusions and its fields for size and aspect. Use words for framing and look, [render control](render-control.md) for required geometry or occlusion, and positive descriptions or the endpoint's negative field for exclusions.

## Input images

<!-- @reference [FLUX image editing](https://docs.bfl.ml/flux_3/flux3_image_layout.md) distinguishes the base, ordered references and box constraints. [scenario-labs/skills](https://github.com/scenario-labs/skills): image editing separates prompt-driven edits from tools that read settings. -->

Label each input in documented order with its subject and role (identity, wardrobe, palette, geometry), noting the first image may set edit base, mask target or aspect. Replace or narrow any reference competing with the shot.

## Consistency

Repeat defining subject traits from records in every prompt and generate related views as a set when supported; fix drift by correcting input roles or restoring frozen references. Consider a character LoRA when references repeatedly drift, training on frozen canon and accepted images across poses, angles, light and shot sizes, stopping before overfitting, freezing weights and logging training images.

## Lettering

Quote exact text with position and typeface, verify legibility at delivery size and composite fixed lettering if generation alters it.

## Rewriting and grounding

Disable optional prompt rewriting or web grounding when wording or visible facts are fixed; otherwise record revised prompts and grounding sources when exposed.

# Inputs for a generated form

## Images

<!-- @reference [Meshy image to 3D](https://docs.meshy.ai/en/webapp/image-to-3d), [Meshy image tips](https://help.meshy.ai/en/articles/15723519-how-to-get-better-image-to-3d-results-in-meshy) and [Tripo image tips](https://www.tripo3d.ai/blog/best-images-for-image-to-3d) describe inputs for single-image reconstruction. -->

Supply a reference image when appearance is decided. It shows:

- one uncropped subject filling most of the frame, with a margin on every side
- a plain contrasting background or real transparency, never a gradient or reflective floor
- even diffuse light without glare or hard shadows, because a shadow becomes a dark patch in the texture
- a distant front or three-quarter view with a long lens, because perspective distortion becomes geometry
- each small part the use needs, such as an eye, a finger or a lever, large enough to read and apart from its neighbours
- the resolution in the model guide, without an enhancement that redraws input details

If the model crops or removes backgrounds, provide a square image with a real alpha channel to protect the silhouette.

A transparent or mirroring surface and a part thinner than the model resolves, such as glass or hair, reconstruct poorly. Give such a subject an opaque reference or [build](../crafting/SKILL.md) those parts in code.

### Pose

<!-- @reference [Meshy's character guide](https://help.meshy.ai/en/articles/16102152-fix-character-pose-face-and-hand-issues-in-meshy) explains how pose and hand visibility affect reconstruction and rigging. -->

Use the target skeleton's rest pose. Keep moving parts apart and remove objects that occlude the body or fuse with it before rigging.

### Several views

<!-- @reference [Meshy multi-image](https://docs.meshy.ai/en/api/multi-image-to-3d) and [Tripo multiview](https://developers.tripo3d.com/en/docs/generation-multiview-to-model/standard) specify the accepted views. -->

Follow the model's view list and order. Keep light, style, distance and scale consistent, isolate the subject and show distinct sides. Use registered views from one shape where available, otherwise a model-supported turnaround or missing views generated from the first.

## Shape

Start with the existing geometry and choose a technique by what must hold. [3D models](models.md#shape-techniques) names implementations.

| Technique | What must hold |
| --- | --- |
| Geometry condition | The layout and proportions, while detail is added. Supply appearance separately, and control adherence by the strength setting where the model adds noise to the condition. |
| Texture on the given mesh | Exact geometry while adding appearance. Use it once the shape is final, because on a coarse form it only paints the primitives. |
| Refinement of the given mesh | The silhouette, while surface detail is added. It expects a mesh already near the final shape, far finer than a few primitives. |
| Views rendered from the shape | The layout, loosely, when no model takes a shape. Render depth or normals from fixed cameras, restyle them under depth control with shared references, generated together or with earlier views as context, then use a multiview model or reproject onto the shape. |
| Pose condition | A body's skeleton, when the model's condition was made for that anatomy. Otherwise generate the body in its [rest pose](#pose). |

Rig a generated body with a service that accepts the target skeleton or a model that predicts weights for it, and bind the result to those exact joints under [Rigging](../rigging.md).

## Text

<!-- @reference [Meshy prompting](https://docs.meshy.ai/en/webapp/guides/prompting), [Tripo text to model](https://developers.tripo3d.com/en/docs/generation-text-to-model/standard) and [Rodin Gen-2.5](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5) document model-specific guidance and prompt fields. -->

Use text alone only when no image or shape is available. With other inputs, follow the model guide and describe only missing information.

Unless the guide specifies an order, name the subject, materials, style and technical constraints in that order, with concrete shape, material and scale. Use the model's negative field for exclusions when available, or state them plainly. If the model starts from a generated image, write the prompt for that image.

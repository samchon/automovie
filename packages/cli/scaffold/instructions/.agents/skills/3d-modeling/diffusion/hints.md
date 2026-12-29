# Inputs for a generated form

## Images

<!-- @reference [Meshy image to 3D](https://docs.meshy.ai/en/webapp/image-to-3d), [Meshy image tips](https://help.meshy.ai/en/articles/15723519-how-to-get-better-image-to-3d-results-in-meshy) and [Tripo image tips](https://www.tripo3d.ai/blog/best-images-for-image-to-3d) describe inputs for single-image reconstruction. -->

For fixed appearance, supply a reference image with these features.

- one uncropped subject with margin on all sides
- plain contrasting background or real alpha (avoid gradients and reflective floors)
- even diffuse lighting (avoid baked shadow patches)
- distant front or three-quarter view with a long lens (avoid perspective distortion)
- every small required part (eye, finger, lever) readable and separated from neighbors

If the model crops images or removes backgrounds automatically, send a square image with real alpha to protect the silhouette.

For transparent, mirrored or subpixel-thin parts such as glass or hair, supply opaque references or [build the parts](../crafting/SKILL.md) in code.

### Pose

<!-- @reference [Meshy's character guide](https://help.meshy.ai/en/articles/16102152-fix-character-pose-face-and-hand-issues-in-meshy) explains how pose and hand visibility affect reconstruction and rigging. -->

Use the target skeleton's rest pose. Separate moving parts and remove touching or occluding objects to prevent fusion.

### Several views

<!-- @reference [Meshy multi-image](https://docs.meshy.ai/en/api/multi-image-to-3d) and [Tripo multiview](https://developers.tripo3d.com/en/docs/generation-multiview-to-model/standard) specify the accepted views. -->

Supply the views the model accepts in the required order. Render them from one shape if available. Otherwise generate a consistent turnaround. Match lighting, style, distance and scale across views.

## Shape

Choose a [3D conditioning technique](models.md#shape-techniques) by what must stay fixed.

| Technique | What must hold |
| --- | --- |
| Geometry condition | Layout and proportions while adding detail. Supply appearance separately and tune adherence strength |
| Texture on given mesh | Exact final geometry while adding appearance (never paint coarse primitives) |
| Mesh refinement | Near-final silhouette while adding surface detail (finer than coarse primitives) |
| Views rendered from shape | Loose layout when no model takes 3D geometry. Restyle depth/normal renders with shared references, then reconstruct or reproject |
| Pose condition | Skeleton anatomy supported by the model. Otherwise generate in [rest pose](#pose) |

Rig generated bodies with a service accepting the target skeleton or a weight predictor, then bind to those exact joints under [rigging](../rigging.md).

## Text

<!-- @reference [Meshy prompting](https://docs.meshy.ai/en/webapp/guides/prompting), [Tripo text to model](https://developers.tripo3d.com/en/docs/generation-text-to-model/standard) and [Rodin Gen-2.5](https://docs.hyper3d.ai/en/api-specification/rodin-gen2-5) document model-specific guidance and prompt fields. -->

Use text alone only when neither image nor shape exists. Describe only what other inputs omit. If the model first generates an image, prompt for that image.

# Inputs for a generated form

## Images

For fixed appearance, supply a reference image with these features.

- one uncropped subject with margin on all sides
- plain contrasting background or real alpha (avoid gradients and reflective floors)
- even diffuse lighting (avoid baked shadow patches)
- distant front or three-quarter view with a long lens (avoid perspective distortion)
- every small required part readable and separated from neighbors

If the model crops images or removes backgrounds automatically, send a square image with real alpha to protect the silhouette.

For transparent, mirrored or subpixel-thin parts, supply opaque references or [build the parts](../crafting/SKILL.md) in code.

### Pose

Use the target skeleton's rest pose. Separate moving parts and remove touching or occluding objects to prevent fusion.

### Several views

Supply the views the model accepts in the required order. Render them from one shape if available. Otherwise generate a consistent turnaround. Match lighting, style, distance and scale across views.

## Shape

Choose a [3D conditioning technique](models.md#shape-techniques) by what must stay fixed.

| Technique | What must hold |
| --- | --- |
| Geometry condition | Layout and proportions while adding detail |
| Texture on given mesh | Exact final geometry while adding appearance |
| Mesh refinement | Near-final silhouette while adding surface detail, finer than coarse primitives |
| Views rendered from shape | Loose layout when no model takes 3D geometry |
| Pose condition | Skeleton anatomy supported by the model |

Supply appearance separately and tune adherence strength. Never paint coarse primitives. For rendered views, restyle depth and normal renders with shared references, then reconstruct or reproject. Otherwise generate in [rest pose](#pose).

Rig generated bodies with a service accepting the target skeleton or a weight predictor, then bind to those exact joints under [rigging](../rigging.md).

## Text

Use text alone only when neither image nor shape exists. Describe only what other inputs omit. If the model first generates an image, prompt for that image.

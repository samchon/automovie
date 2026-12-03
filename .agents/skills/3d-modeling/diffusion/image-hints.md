# Image hints

Supply a reference image when appearance is decided.

## One image

<!-- @reference [Meshy image to 3D](https://docs.meshy.ai/en/webapp/image-to-3d), [Meshy image tips](https://help.meshy.ai/en/articles/15723519-how-to-get-better-image-to-3d-results-in-meshy) and [Tripo image tips](https://www.tripo3d.ai/blog/best-images-for-image-to-3d) describe inputs for single-image reconstruction. -->

Each image given to the model shows:

- one uncropped subject filling most of the frame, with a margin on every side
- a plain contrasting background or real transparency
  - Remove gradients or reflections the service reads as foreground.
- even diffuse light without glare or hard shadows
  - Check whether input shadows become texture.
- the endpoint's required view with little perspective distortion
- readable features, including separated fingers for a rigged hand
- the resolution in the model guide
  - Disable optional enhancement if it redraws required features.

When preprocessing changes the silhouette, use an admitted aspect ratio and alpha channel. Check the actual crop when the service exposes it.

When reflections or very thin features confuse reconstruction, render an opaque reference or craft the affected part.

## Pose

<!-- @reference [Meshy's character guide](https://help.meshy.ai/en/articles/16102152-fix-character-pose-face-and-hand-issues-in-meshy) explains how pose and hand visibility affect reconstruction and rigging. -->

Prepare a deforming subject in the target rig's rest pose with enough separation to distinguish moving parts. Generate detachable props separately when they obscure the rig.

## Several views

<!-- @reference [Meshy multi-image](https://docs.meshy.ai/en/api/multi-image-to-3d) and [Tripo multiview](https://developers.tripo3d.com/en/docs/generation-multiview-to-model/standard) specify the accepted views. -->

For multi-view input, follow the model's view list and order. Keep light, style, distance and scale consistent, isolate the subject and show distinct sides.

Use registered views from one shape where available. Otherwise use a model-supported turnaround or generate missing views from the first.

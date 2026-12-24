# Image hints

Supply a reference image when appearance is decided.

## One image

<!-- @reference [Meshy image to 3D](https://docs.meshy.ai/en/webapp/image-to-3d), [Meshy image tips](https://help.meshy.ai/en/articles/15723519-how-to-get-better-image-to-3d-results-in-meshy) and [Tripo image tips](https://www.tripo3d.ai/blog/best-images-for-image-to-3d) describe inputs for single-image reconstruction. -->

Each image given to the model shows:

- one uncropped subject filling most of the frame, with a margin on every side;
- a plain contrasting background or real transparency, never a gradient or reflective floor;
- even diffuse light without glare or hard shadows, because a shadow becomes a dark patch in the texture;
- a distant front or three-quarter view with a long lens, because perspective distortion becomes geometry;
- each small part the use needs, such as an eye, a finger or a lever, large enough to read and apart from its neighbours;
- the resolution in the model guide, without enhancement that redraws input details.

If the model crops or removes backgrounds, provide a square image with a real alpha channel to protect the silhouette.

A transparent or mirroring surface and a part thinner than the model resolves, such as glass or hair, reconstruct poorly. Give such a subject an opaque reference or build those parts in code.

## Pose

<!-- @reference [Meshy's character guide](https://help.meshy.ai/en/articles/16102152-fix-character-pose-face-and-hand-issues-in-meshy) explains how pose and hand visibility affect reconstruction and rigging. -->

Keep moving parts apart and remove objects that occlude the body or fuse with it before rigging. Use the target skeleton's rest pose.

## Several views

<!-- @reference [Meshy multi-image](https://docs.meshy.ai/en/api/multi-image-to-3d) and [Tripo multiview](https://developers.tripo3d.com/en/docs/generation-multiview-to-model/standard) specify the accepted views. -->

For multi-view input, follow the model's view list and order. Keep light, style, distance and scale consistent, isolate the subject and show distinct sides.

Use registered views from one shape where available. Otherwise use a model-supported turnaround or generate missing views from the first.

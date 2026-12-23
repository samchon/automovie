# Delivery view

## Frame the action

<!-- @reference AutoMovieRenderInspectionCamera.precheckFilm and production camera checks. -->

Check the approach, closest overlap and separation in the delivery crop. For a handoff, keep both holders' grips and the object distinguishable against the background. If one body hides the change of grip, move the camera or stagger the actors. Light the contact from a source the set explains.

## Preserve the cue

<!-- @reference Production diffusion hints and request inputs. -->

Choose the lightest control the receiver supports that preserves the cue. Use tracks for travel, pose for articulation and depth for ordering. Compare a short take with and without dense control channels if it copies the coarse silhouette into the result.

## Align the controls

<!-- @reference Production diffusion requests and image conditioning. `IAutoMovieControlRecordCamera` and `IAutoMoviePinholeCamera` in `@automovie/interface`. -->

Render each control with the hint's camera, crop, frame range and rate. Check the receiver's units, depth direction and mask polarity. Overlay the first frame, decisive contact and last frame on the hint before submitting the interval.

If the receiver takes a camera path, read it from `cameras` in the render's `controls/record.json`. Each frame gives the `guide` camera that drew its controls as COLMAP `PINHOLE` intrinsics and a world-to-camera pose on OpenCV axes.

If the receiver takes a pose picture, render `--passes pose` with the `--pose` it was trained on: `coco18` or `coco-wholebody` for people, a landmark set that the film's `passes` add with `AutoMovieRenderPass.pose` for an animal or a machine, or `bone-segments` for any rig. For the feet and face of `coco-wholebody`, also give `--landmarks` a JSON file of bound surface points.

If the receiver takes point tracks, name each point with `--track` and read `tracks` from the same record. Pass its `occluded` and `offscreen` samples as invisible, and start a new track after a cut.

If the receiver takes optical flow, render with `--flow` and read `flow` from the same record. Each frame's `.flo` file gives the forward flow to the next frame in pixels, `x` right and `y` down. Pass a pixel whose value is `1e10`, black in its validity picture, as unknown.

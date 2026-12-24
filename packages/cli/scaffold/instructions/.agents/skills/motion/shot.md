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

Read what the receiver takes from the render's `controls/record.json`:

- For a camera path, `cameras` gives the `guide` camera of each frame as COLMAP `PINHOLE` intrinsics and a world-to-camera pose on OpenCV axes.
- For point tracks, name each point with `--track` and read `tracks`. Pass `occluded` and `offscreen` samples as invisible, and start a new track after a cut.
- For optical flow, render with `--flow` and read `flow`. It runs forward to the next frame in pixels, `x` right and `y` down. Pass a pixel whose value is `1e10`, black in its validity picture, as unknown.

For a pose picture, render `--passes pose` with the `--pose` the receiver was trained on: `coco18` or `coco-wholebody` for people, a landmark set that the film's `passes` add with `AutoMovieRenderPass.pose` for an animal or a machine, or `bone-segments` for any rig. For the feet and face of `coco-wholebody`, also give `--landmarks`.

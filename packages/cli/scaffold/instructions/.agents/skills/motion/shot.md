# Delivery view

## Frame the action

<!-- @reference AutoMovieRenderInspectionCamera.precheckFilm and production camera checks. -->

Check approach, closest overlap and separation in the delivery crop. Keep both grips and the object legible through handoffs. Adjust camera or actor stagger if a body hides the grip change.

## Preserve the cue

<!-- @reference Production diffusion hints and request inputs. -->

Use the lightest receiver-supported control that preserves the cue. Choose tracks for travel, pose for articulation and depth for ordering. If dense control leaks coarse silhouettes into output, compare a short take without it.

## Align the controls

<!-- @reference Production diffusion requests and image conditioning. `IAutoMovieControlRecordCamera` and `IAutoMoviePinholeCamera` in `@automovie/interface`. -->

Render each control with the hint's camera, crop, frame range and rate, matching the receiver's units, depth direction and mask polarity. Overlay first, decisive-contact and last frames on the hint before submission. Read receiver inputs from `controls/record.json`.

- `cameras` gives each frame's `guide` camera as COLMAP `PINHOLE` intrinsics and world-to-camera pose on OpenCV axes.
- For point tracks, pass `--track` and read `tracks`. Mark `occluded` and `offscreen` samples invisible. Start new tracks after cuts.
- For optical flow, pass `--flow` and read forward pixel flow (`x` right, `y` down). Treat `1e10` (black in the validity image) as unknown.
- For pose, render `--passes pose` with the trained `--pose` set (`coco18`, `coco-wholebody`, animal/machine landmarks or `bone-segments`). Add missing rig sets to the film's `passes` via `AutoMovieRenderPass.pose`.

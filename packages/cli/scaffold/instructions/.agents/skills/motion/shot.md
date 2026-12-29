# Delivery view

## Frame the action

<!-- @reference AutoMovieRenderInspectionCamera.precheckFilm and production camera checks. -->

Check approach, closest overlap and separation in the delivery crop. Keep both grips and the object legible through handoffs. Adjust camera or actor stagger if a body hides the grip change.

## Preserve the cue

<!-- @reference Production diffusion hints and request inputs. -->

Choose the lightest receiver-supported control that preserves the cue. Use tracks for travel, pose for articulation and depth for ordering. If dense control introduces coarse silhouettes into the result, compare a short take without dense control.

## Align the controls

<!-- @reference Production diffusion requests and image conditioning. `IAutoMovieControlRecordCamera` and `IAutoMoviePinholeCamera` in `@automovie/interface`. -->

1. Render each control with the hint's camera, crop, frame range and rate. Match the receiver's units, depth direction and mask polarity.
2. Before submission, overlay the first and last frames and every decisive contact frame on the hint.
3. Read receiver inputs from `controls/record.json`.

- Read each frame's `guide` camera from `cameras`. Use COLMAP `PINHOLE` intrinsics and the world-to-camera pose on OpenCV axes.
- For point tracks, pass `--track` and read `tracks`. Mark `occluded` and `offscreen` samples invisible. Start new tracks after cuts.
- For optical flow, pass `--flow` and read forward pixel flow (`x` right, `y` down). Treat `1e10` (black in the validity image) as unknown.
- For pose, render `--passes pose` with the trained `--pose` set (`coco18`, `coco-wholebody`, animal/machine landmarks or `bone-segments`). Add missing rig sets to the film's `passes` via `AutoMovieRenderPass.pose`.

# Render control

Use a render for pose, camera and shape, and accepted canon references for appearance.

- For approximate composition, label the render as the pose and camera reference.
- For required geometry, [align](../motion/shot.md#align-the-controls) a supported structural control rendered at output size in the adapter's convention.

Restyle with image-to-image control. Add structural controls if geometry drifts. Resolve conflicting inputs before increasing control strength.

## Shot frames

1. Render the opening hint frame at the video input aspect ratio.
2. Generate the shot frame from that render and the canon references.
3. If the endpoint requires another size or aspect ratio, preserve the composition and check it after mapping the frame back.
4. Match each frame to its shot instant and to the pose and camera of any motion guide.

[Overlay](../visual-debugging/comparison.md#reading-the-difference) the result on the render. Check silhouettes, facing, horizon, occlusions and planned reveals.

For cuts, held outcomes, later entrances or loose appearance guidance, derive end frames or keyframes from the corresponding hint frames. For other angles, render the coarse set from each shot camera and restyle against one canon plate.

## Control images

For shapes the model renders poorly by default (hands, feet, paws or hooves, for example), add a neutral entity render beside its canon reference. Apply it loosely under [control channels](../motion/shot.md#preserve-the-cue).

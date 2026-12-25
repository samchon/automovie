# Render control

Use a render for pose, camera and shape, and accepted canon references for appearance.

For approximate composition, label the render as the pose and camera reference. For required geometry, render a supported structural control in the adapter's convention under [channel alignment](../motion/shot.md#align-the-controls), at the output size. Restyle with image-to-image control, and add structural controls if geometry drifts. Resolve conflicting inputs before increasing control strength.

## Shot frames

Render the opening hint frame at the video input aspect ratio, and generate the frame from it and the canon references. If the endpoint requires another size or aspect, keep the composition and check it after mapping the frame back. Match each frame to its shot instant and to the pose and camera of any motion guide.

[Overlay](../visual-debugging/comparison.md#reading-the-difference) the result on the render. Check silhouettes, facing, horizon, occlusions and planned reveals.

For cuts, held outcomes, later entrances or loose appearance guidance, derive end frames or keyframes from the corresponding hint frames. For another angle of a place, render the coarse set from each shot camera and restyle it against the same canon plate.

## Control images

For shapes a model renders poorly by default, such as hands, feet, paws or hooves, add a neutral control render from the entity beside its canon reference, applied loosely under [control channels](../motion/shot.md#preserve-the-cue).

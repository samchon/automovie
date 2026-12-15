# Conditioning

Use a render for pose, camera and shape, and accepted canon references for appearance. Follow the model’s input contract.

## Routes

For approximate composition, label the render as the pose and camera reference. Show required hands or feet in neutral poses. Preserve intended occlusion in shot frames.

For required geometry, choose a supported structural control. Render it in the adapter's convention under [channel alignment](../../motion/control-channels.md#channel-alignment). Match the output size and use supported masks and strengths. See [dense channels](../../motion/control-channels.md#dense-channels) for coarse shapes.

Restyle with image-to-image control. If geometry drifts, add structural controls. Compare individual frames and resolve conflicting inputs before increasing control strength.

## Shot frames

Match each frame anchor to its shot instant. If the endpoint also accepts a motion guide, match their poses and cameras.

Render the opening hint frame at the video input aspect ratio. If the image endpoint requires another size or aspect, preserve composition and verify it after mapping back.

Generate the frame from the render and canon references. [Overlay](../../visual-debugging/comparison.md#reading-the-difference) it on the render. Check silhouettes, facing, horizon, occlusions and planned reveals.

For cuts, held outcomes, later entrances or loose appearance guidance, derive supported end frames or keyframes from the corresponding hint frames.

## Place angles

Render the coarse set from each shot camera. Restyle each angle against the same canon plate to preserve the layout.

## Control images

For shapes a model renders poorly by default, add a neutral control render from the entity beside its canon reference. Apply it loosely under [dense channels](../../motion/control-channels.md#dense-channels).

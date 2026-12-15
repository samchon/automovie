# Hints

A guide can influence the result without reproducing its frames.

## Hint video and channels

### Editing and reference video

For an edit, send the hint as the source. Compare matched frames for changes in framing, position and timing, including crops, zooms and recentering.

For reference generation, send the hint as a reference and name what it supplies, such as blocking or camera movement. Supply appearance separately for coarse forms. Reinforce pose or framing with a supported [shot frame](../../image/diffusion/conditioning.md#shot-frames).

### Layout and control adapters

For a gray-layout adapter, provide a readable blockout and any required first frame. Inspect whether the take holds the camera path and placements.

Match [control channels](../../motion/control-channels.md#channels-to-render) to cues. Use tracks for screen position or pose for a gesture. Use only supported weights and masks. Check whether dense guidance also preserves unwanted coarse shapes.

### Geometry and material channels

Verify geometry, material and lighting formats. The installed material channel supplies base color. If more properties are required, supply them separately or change receivers.

## Still frames

Send matched first or last frames in their timed roles. Describe the [motion between them](prompts.md#still-frames).

## Character and speech animation

For motion transfer, verify how many characters the endpoint controls and which subject it selects.

Use adopted dialogue audio when the endpoint can make the matching mouth or gesture. Add a pose or reference video only if the same mode accepts both.

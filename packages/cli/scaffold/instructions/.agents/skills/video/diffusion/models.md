# Video models

## Choose an endpoint

Follow [model choice](../../production/model-choice.md) for the role below. Verify which input roles the endpoint combines in the required mode of editing, extension or generation.

Verify audio input and sound generation separately.

## Hint video and channels

### Video editing and reference generation

An editing endpoint changes the submitted video. A reference endpoint makes a new video that takes a character, camera path or action from it. Select the mode for the desired operation.

Look for timed keyframes when a change must land at a particular instant.

### Layout and structural control

| Input | Look for |
| --- | --- |
| The coarse render | A layout-to-video or previs-to-video endpoint |
| A rendered [channel](../../motion/shot.md#preserve-the-cue) | A control or adapter for that signal, such as depth, edges, pose or tracks |
| Several channels | A separate weight, and a region mask, for each |
| A base image checkpoint | A video model that accepts it with its adapters |

State in the prompt what a proxy stands for when the endpoint sees the coarse render itself.

### Geometry and material channels

Check the full channel contract of a model that renders from geometry, material and lighting channels before choosing it.

## Still-frame generation

A frame anchor fixes the picture at its instant. An asset reference supplies identity or appearance without a time. Submit an image in the field that has the role you need.

## Other roles

| Need | Look for |
| --- | --- |
| Dialogue on a finished face | A dubbing model, with one bound audio track for each speaker |
| Motion moved to another performer | A motion transfer model that accepts the performer's body and the number of performers |
| A longer take | An extension endpoint, checking how much of the source it returns |

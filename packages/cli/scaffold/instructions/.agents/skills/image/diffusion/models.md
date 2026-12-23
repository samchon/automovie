# Image models

Follow [model choice](../../production/model-choice.md) for the role below.

## Reference generation and instruction edits

| Need | Look for |
| --- | --- |
| A subject kept across images | Subject references, with the count each request admits |
| A look kept across images | A style reference apart from the subject reference |
| A change in one place | A mask, box or markup that names the region |
| A related set | A mode that generates the set in one request |
| Transparency | An alpha output |

Check whether a mask confines the edit or only guides it.

## Structure and identity adapters

Use a structural adapter for edges, pose or depth and an image adapter for appearance or identity. Tune separate scales under [render control](conditioning.md#routes) where supported.

Check the base, adapters including character LoRAs, face encoder and annotator separately. Verify weight licenses independently of code licenses.

## Multi-view and finishing

For [turnaround views](../turnaround-views.md), look for a multi-view model or adapter that accepts the image or geometry you have.

Choose a precision upscaler or a creative one under [finishing](finishing.md#upscaling).

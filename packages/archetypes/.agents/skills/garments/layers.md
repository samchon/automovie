# Combine layers

Combine items worn together on one wearer in a single `IAutoMovieDressing` declaration through the public dressing primitive, listing every layer from skin outward.

Give each occurrence a distinct layer ID passing a complete garment declaration as `garment`. Use a separate dressing layer for an unsewn patch and a scoped garment block for a sewn patch.

When a cut references body measurements from a different wearer than the dressing's wearer, set `cutFor` and keep the layer's supports on the dressing's wearer.

State each layer's placement, [supports](supports.md), opening passages, cut-matching fabric density and permitted stretch.

For a cut with closures, list shut closures in `fastened` or pass `[]` for an open garment.

Set each layer's skin-to-midplane clearance to at least half its fabric thickness, allowing for intervening layers and required gaps, and keep each face at least half its own thickness (including extra plies) from the skin.

## Coverage

Request `coverage` explicitly on the dressing, including regions specified by a patch; omission requests no judgment.

Define each region's bounds with opening margins, list the covering layer IDs in `by`, and set the shared `standoff` range along the outward skin normal.

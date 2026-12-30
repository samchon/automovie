# Combine layers

Use `AutoMovieArchetypeDressing.draft` for the items worn together on one wearer. List every layer from the skin outward, including intermediate layers.

Give each occurrence a distinct layer ID with `AutoMovieArchetypeDressing.layer`. Pass a complete garment declaration as `garment`. Use `AutoMovieArchetypePatch.draft` for a separate patch and a [block](composition.md#choose-a-piece) for a sewn patch.

For a cut that references body measurements, set `cutFor` when the reference wearer differs from the wearer of the dressing. Leave the layer's supports on the wearer of the dressing.

State each layer's placement, [supports](supports.md) and opening passages. Give its fabric the density stated in the cut and specify the permitted stretch.

For a cut with closures, list the shut closures in `fastened`. Use an empty list for an open garment.

Set each layer's skin-to-midplane clearance to at least half the fabric's thickness. Allow for intervening layers and required gaps.

Keep each face at least half its own thickness from the skin, including extra plies.

## Coverage

Request `coverage` explicitly on the dressing. Include regions specified by a patch. Expect no judgment when `coverage` is omitted.

Define each region's bounds with its opening margins. List the layer IDs that may cover it together in `by`. Set the shared `standoff` range for all regions along the outward skin normal.

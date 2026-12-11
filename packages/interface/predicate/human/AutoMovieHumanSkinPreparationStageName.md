# src/human/AutoMovieHumanSkinPreparationStageName.ts#AutoMovieHumanSkinPreparationStageName

## @evidence contracts/development/common.md#meaningful-documentation

Each name labels one timed operation in a cold skin preparation. The declaration lists them in execution order. The body stage distributes smoothed weights after the rest normals are ready. It runs only for the driven body rig. Contact is absent when preparing a comparison baseline with contact disabled.

## @evidence contracts/development/design.md#principled-representation

A closed union restricts each stage record to a named operation. The builder appends records as it finishes each stage, measuring elapsed milliseconds on the same monotonic clock throughout. Decoding a stored preparation runs none of these stages and returns an empty list.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prepared skin and capture reports exchange this list of names through the shared preparation stage record. A separate body stage distinguishes the cost of distributing weights from mesh smoothing. The timings belong to the records, while the weight tables and helper laws stay in the Human builder.

# src/motion/IAutoMovieMotionHumanPerformanceState.ts#IAutoMovieMotionHumanPerformanceState.IPropState

## @evidence contracts/development/common.md#meaningful-documentation

The per-prop writer reader returns articulation tracks in film order. During final settlement a failure callback can collect refusals to resolve individual authored tracks. Without a callback a failed track propagates its refusal. Once settlement finishes, the writer reader and travel sampler share the accepted set of writers.

## @evidence contracts/development/design.md#principled-representation

Each writer names a single articulation coordinate, source and film window. The settlement owner holds separate writer candidates and installs the final reader only after it admits a consistent set. The refusal carries the original motion axis and measured value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The optional callback gives the settlement owner batch reporting through the existing motion refusal. An ordinary read uses the same writer reader, and sampling uses its accepted travel without reconstructing the authored tracks.

# src/validation/IAutoMovieValidationFailed.ts#IAutoMovieValidationFailed

## @evidence contracts/development/common.md#meaningful-documentation

Failure reports error-severity findings and any warnings that the same operation collected.

## @evidence contracts/development/design.md#principled-representation

The failure tag marks a request the operation could not realize. The finding producer establishes coverage and order.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Both retained fallbacks and failures without fallback data share the error and warning fields.

# src/validation/IAutoMovieCameraError.ts#IAutoMovieCameraError

## @evidence contracts/development/common.md#meaningful-documentation

The finding addresses a film shot. When known it records a blocker path, the fraction of blocked witnesses, the first and last affected sample seconds and screen-space bounds in normalized device coordinates.

## @evidence contracts/development/design.md#principled-representation

The camera domain distinguishes occlusion, clipping and scale. Missing optional observations preserve the difference between unavailable evidence and a measured value.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Headless checks preserve projected bounds and sparse visibility evidence for later camera and delivery inspection.

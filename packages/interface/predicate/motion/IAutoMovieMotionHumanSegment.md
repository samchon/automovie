# src/motion/IAutoMovieMotionHumanSegment.ts#IAutoMovieMotionHumanSegment.IIdle

## @evidence contracts/development/common.md#meaningful-documentation

The reader uses film seconds. It yields quiet breathing and sway during supported holds that have no conflicting hold, contact, layer or overlay. The posture reader applies the result to trunk joints and keeps the current root and supports.

## @evidence contracts/development/design.md#principled-representation

An undefined sample means idle is absent at that second. A defined sample carries the three contributions already evaluated against one envelope.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The prepared idle object owns span membership, overlap checks and applying the sample. The display and pose readers consume that same object.

# src/motion/IAutoMovieMotionHumanSegment.ts#IAutoMovieMotionHumanSegment.IIdleSample

## @evidence contracts/development/common.md#meaningful-documentation

Breath is a unitless volume. Along and across are sagittal and lateral corrections in degrees. These values contribute to the held trunk only.

## @evidence contracts/development/design.md#principled-representation

Each contribution uses the same elapsed-time envelope, evaluated once by the idle owner.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The sample exposes the computed contributions the posture reader adds. It keeps the span and seeded source in the prepared idle.

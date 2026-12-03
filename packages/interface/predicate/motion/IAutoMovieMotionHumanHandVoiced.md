# src/motion/IAutoMovieMotionHumanHandVoiced.ts#IAutoMovieMotionHumanHandVoiced

## @evidence contracts/development/common.md#meaningful-documentation

The notes are in their authored order. The duration in seconds starts at the first onset, while the last release or key return has its second on the shared score clock.

## @evidence contracts/development/design.md#principled-representation

The measurement fixes both timing fields with the same release instant. The success discriminant separates the admitted voicing from its refusal.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Callers can size a score phase that includes the initial rest with the end, or use the onset-relative duration for spacing the performance itself. Both are calculated by the hand's voicing owner.

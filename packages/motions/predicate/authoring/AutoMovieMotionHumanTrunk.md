# src/authoring/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.IPitchKey

## @evidence contracts/development/common.md#meaningful-documentation

The direction selects how the authored angular offset in degrees acts on the entry's pitch.

## @evidence contracts/development/design.md#principled-representation

The direction is one of the two sagittal directions. The entry posture supplies the pitch, roll and joints left unspecified by the offset.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The trunk command accepts the relative tilt and returns the existing exercise key used by a support fit.

# src/authoring/AutoMovieMotionHumanTrunk.ts#AutoMovieMotionHumanTrunk.pitchKey

## @evidence contracts/development/common.md#meaningful-documentation

An omitted offset reads the entry key. A supplied offset changes pitch alone, and the result gives the support fitter its preferred posture.

## @evidence contracts/development/implementation.md#principled-implementation

The key keeps the entry's joints and roll. Its yaw and lift are zero changes in the support fit's frame.

## @evidence contracts/development/implementation.md#efficient-algorithms

The fixed key uses one entry posture read and at most one signed pitch addition. It prepares no sample function.

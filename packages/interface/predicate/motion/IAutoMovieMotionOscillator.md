# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IPairEnd

## @evidence contracts/development/common.md#meaningful-documentation

Each end carries its inertial mass in kilograms and its world position and velocity in the inherited state.

## @evidence contracts/development/design.md#principled-representation

A positive mass belongs to a position and velocity together. The oscillator's preparation rejects nonpositive masses before computing the shares.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Extending the existing state adds only the inertial quantity required for the reciprocal response.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IPair

## @evidence contracts/development/common.md#meaningful-documentation

The spring contains two ends in one world frame, a rest vector from first to second in metres, and the existing frequency and damping specification.

## @evidence contracts/development/design.md#principled-representation

The order of the named ends fixes the sign of the rest vector and the relative mode. Preparation enforces the positive masses and frequency and nonnegative damping.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The contract reuses the single oscillator's spring parameters and provides only the two initial states and their spring rest separation.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IPairSample

## @evidence contracts/development/common.md#meaningful-documentation

The sample carries the simultaneous world positions and velocities of both ends.

## @evidence contracts/development/design.md#principled-representation

Both named outputs keep the input order and report one physical state each at the same time.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Returning both ends together exposes the reciprocal solve while reading its relative mode once.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IPairResponse

## @evidence contracts/development/common.md#meaningful-documentation

The prepared response describes an extension bound in metres and reads simultaneous states at nonnegative elapsed seconds.

## @evidence contracts/development/design.md#principled-representation

The bound is fixed for the admitted spring. A separate reader accepts only time, which cannot affect its prepared coefficients.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Callers use the bound for possible clearance and sample both bodies through the same reader. The oscillator owns all coefficients.

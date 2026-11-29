# src/motion/IAutoMovieMotionInfluence.ts#IAutoMovieMotionInfluence

## @evidence contracts/development/common.md#meaningful-documentation

The comment defines the weight as 0 outside a window, a peak between two minimum-jerk ramps (Flash and Hogan 1985), and states the two limits a valid influence keeps: the ramps fit the window and the peak lies in [0, 1].

## @evidence contracts/development/design.md#principled-representation

Five numbers in action seconds fix the whole weight curve in closed form, so any second is evaluated alone and the record serialises as data. Instants are resolved to seconds by the phases that build it, so the record does not depend on any clock.

## @evidence contracts/development/design.md#minimal-and-owned-surface

The record is entity-agnostic and carries no evaluation code. `AutoMovieEngineMotionStack.weight` owns the evaluation, and the phases' `influence` owns building it from instants.

# src/motion/IAutoMovieMotionInfluence.ts#IAutoMovieMotionInfluence.from

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin: seconds since the action's start at which the weight leaves 0.

# src/motion/IAutoMovieMotionInfluence.ts#IAutoMovieMotionInfluence.to

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the unit and origin: seconds since the action's start at which the weight is back at 0.

# src/motion/IAutoMovieMotionInfluence.ts#IAutoMovieMotionInfluence.rise

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the ramp's length in seconds and the meaning of 0: a step to the peak at `from`.

# src/motion/IAutoMovieMotionInfluence.ts#IAutoMovieMotionInfluence.fall

## @evidence contracts/development/common.md#meaningful-documentation

The comment gives the ramp's length in seconds and the meaning of 0: a step back to 0 at `to`.

# src/motion/IAutoMovieMotionInfluence.ts#IAutoMovieMotionInfluence.peak

## @evidence contracts/development/common.md#meaningful-documentation

The comment states the plateau's weight and its range, [0, 1].

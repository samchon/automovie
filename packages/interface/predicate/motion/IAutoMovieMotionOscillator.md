# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator

## @evidence contracts/development/common.md#meaningful-documentation

The JSDoc names the equation, how the frequency enters it, the engine owner that reads it and the uses it serves: a catch's give and a sprung part settling.

## @evidence contracts/development/design.md#principled-representation

A state is a displacement and its rate per axis, a spring is a natural frequency and a damping ratio, and a peak is a time and a displacement per unit of initial rate. Together they are exactly what the closed-form free response needs and returns, so no reader re-derives them.

## @evidence contracts/development/design.md#minimal-and-owned-surface

One namespace block holds the oscillator's four records; `AutoMovieEngineMotionOscillator` is their only producer, and `AutoMovieMotionHumanIntercept.give` its first consumer.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IState

## @evidence contracts/development/common.md#meaningful-documentation

The displacement from rest and its rate, with their units.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.ISpring

## @evidence contracts/development/common.md#meaningful-documentation

The natural frequency in hertz, positive, and the damping ratio, non-negative, with what each regime of the ratio does.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IAdvance

## @evidence contracts/development/common.md#meaningful-documentation

The start state and the elapsed seconds, non-negative, beside the spring.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IPeak

## @evidence contracts/development/common.md#meaningful-documentation

The turning point's seconds and the displacement there per unit of initial rate, both positive, and what they describe.

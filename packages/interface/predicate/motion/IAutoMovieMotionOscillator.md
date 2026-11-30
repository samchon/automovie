# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IState

## @evidence contracts/development/common.md#meaningful-documentation

The displacement from rest and its rate, with their units.

## @evidence contracts/development/design.md#principled-representation

A free oscillator's whole state is its displacement from rest and that displacement's rate, per axis; the closed-form response needs nothing else to continue from any second.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two vectors, read and returned by `AutoMovieEngineMotionOscillator.advance`.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.ISpring

## @evidence contracts/development/common.md#meaningful-documentation

The natural frequency in hertz, positive, and the damping ratio, non-negative, with what each regime of the ratio does.

## @evidence contracts/development/design.md#principled-representation

The natural frequency and the damping ratio are the two coefficients of the normalised equation `x'' + 2ζω x' + ω² x = 0`, so the regime (under, critically or over damped) follows from the ratio alone.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers, shared by `advance` and `peak`, which read only the spring.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IAdvance

## @evidence contracts/development/common.md#meaningful-documentation

The start state and the elapsed seconds, non-negative, beside the spring.

## @evidence contracts/development/design.md#principled-representation

An advance is a spring, a start state and the elapsed seconds: the exact response is a pure function of these, so a read at any second needs no history.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It extends the spring with the two inputs `advance` adds.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.ISettling

## @evidence contracts/development/common.md#meaningful-documentation

The share the response's envelope must stay within, its range and the usual 2 % value.

## @evidence contracts/development/design.md#principled-representation

A settling time is asked of a spring and a share of the start, the control-engineering criterion, so the answer is the closed-form decay time of the response's slowest exponential.

## @evidence contracts/development/design.md#minimal-and-owned-surface

It extends the spring with the one share `settling` adds.

# src/motion/IAutoMovieMotionOscillator.ts#IAutoMovieMotionOscillator.IPeak

## @evidence contracts/development/common.md#meaningful-documentation

The turning point's seconds and the displacement there per unit of initial rate, both positive, and what they describe.

## @evidence contracts/development/design.md#principled-representation

A release from rest reaches its farthest excursion at a time that does not depend on the initial rate, and the excursion is linear in that rate. The peak is therefore the turning point's time and the displacement per unit rate, which lets a caller bound a give's depth in closed form.

## @evidence contracts/development/design.md#minimal-and-owned-surface

Two numbers, returned by `AutoMovieEngineMotionOscillator.peak` and read by the give to scale its starting rate.

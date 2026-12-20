# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.shimmy

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares an `AutoMovieMotionHumanBase.support` operand that releases and regrips the leading hand at `leadRelease` and `leadGrip` before the following hand transfers at `followRelease` and `arrived`, ending hanging with grip-preserving cuts from `arrived`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template maps only the authored grip pairs, leading side and phase durations into support contact windows and clock phases. Joint trajectories and hanging support remain with the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.test.ts verifies staggered lead/follow contact release and regrip ordering for both sides and public compiler program admission.

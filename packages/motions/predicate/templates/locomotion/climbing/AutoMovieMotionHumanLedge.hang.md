# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.hang

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares an `AutoMovieMotionHumanBase.support` operand holding both authored rim grips with a hanging ending base and grip-preserving cuts to `shimmy`, `mantle`, `climbUp` and `dropDown`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template assembles only the authored grip targets, hold duration and cut declarations. Contact solving, posture fitting and playback remain with the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.test.ts verifies both grip contacts, the hanging ending base, the grip-preserving cut policy and public compiler program admission.

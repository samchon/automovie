# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadderAccess

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a single `AutoMovieMotionHumanBase.climb` operand over the authored ladder, rung count, upper landing target and duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template assembles only the authored ladder access route and phase duration into declaration data. Rung, rail and landing contacts are resolved by the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.test.ts verifies the bound ladder access route, phase duration and public compiler program admission.

# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbLadder

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a single `AutoMovieMotionHumanBase.climb` operand over the authored ladder route, rung count, optional entered grips and duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template assembles only the authored ladder route and phase duration into declaration data. Rung placement, grip selection, contact fitting and playback remain with the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.test.ts verifies the bound ladder route, phase duration and public compiler program admission.

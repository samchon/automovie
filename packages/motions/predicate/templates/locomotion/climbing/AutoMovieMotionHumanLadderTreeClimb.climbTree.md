# src/templates/locomotion/climbing/AutoMovieMotionHumanLadderTreeClimb.ts#AutoMovieMotionHumanLadderTreeClimb.climbTree

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declares a single `AutoMovieMotionHumanBase.climb` operand over the authored tree branches route, destination and duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template assembles only the authored branch route and phase duration into declaration data. Branch selection, hand-foot placement and playback belong to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLadderTreeClimb.test.ts verifies the bound branches route, phase duration and public compiler program admission.

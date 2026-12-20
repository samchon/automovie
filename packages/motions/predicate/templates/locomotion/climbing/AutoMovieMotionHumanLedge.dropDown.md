# src/templates/locomotion/climbing/AutoMovieMotionHumanLedge.ts#AutoMovieMotionHumanLedge.dropDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to `AutoMovieMotionHumanLadderTreeClimb.dropFromBranch` with `dropDown` action and policy identity, composing `AutoMovieMotionHumanFlight.fall` and `AutoMovieMotionHumanFlight.land` from an entered hanging base.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template binds only the authored hold and recovery durations and named fall/landing operands without solving release height, fall duration or landing absorption.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanLedge.test.ts verifies the `dropDown` identity, hanging entry requirement and public compiler program admission.

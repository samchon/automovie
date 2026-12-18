# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.approach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Forwards the approach action through performTravel using AutoMovieMotionHumanStep.approach and walkCuts, returning the prepared approach result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

approach builds only the approach travel declaration from the authored target, gap and route options via the Step primitive and compiles it in performTravel; no path, stop distance or pose is calculated in this template.

# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.walk

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a walk to a floor point through performTravel with AutoMovieMotionHumanStep.prepareWalk and walkCuts, returning the prepared walk result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

walk hands the authored route options to the Step.prepareWalk primitive, whose declareWalk and declareTimedTravel helpers only build floor targets and operation-length phases, and performTravel compiles with prepareBuiltinMotion; no gait calculation remains in the template.

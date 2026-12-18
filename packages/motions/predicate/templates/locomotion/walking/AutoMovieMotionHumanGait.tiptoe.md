# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.tiptoe

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Forwards the walk action through performTravel with the declared tiptoe travel and walkCuts, returning the prepared travel result on its own clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

tiptoe builds literal gait options from the authored params and the cited HUMAN_GAIT_SNEAK data with the toe-first heel angle, then declareWalk and performTravel only create floor targets and compile the composition through prepareBuiltinMotion.

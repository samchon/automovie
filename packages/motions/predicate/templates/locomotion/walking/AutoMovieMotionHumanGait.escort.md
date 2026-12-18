# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.escort

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Delegates to approach after merging the authored escort context with the HUMAN_GAIT_ESCORT data, returning the prepared side-walk result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

escort supplies only the literal HUMAN_GAIT_ESCORT target-side and gap data to approach, which creates the Step travel declaration and compiles it through performTravel without local computation.

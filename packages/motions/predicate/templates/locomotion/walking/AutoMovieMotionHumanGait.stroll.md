# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.stroll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls walk with the action context carrying the authored route merged with the HUMAN_GAIT_STROLL row, returning the prepared walk result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

stroll only overlays the fixed data values of HUMAN_GAIT_STROLL on the caller params and delegates to walk, which routes through prepareWalk and performTravel without computing any stride or pose here.

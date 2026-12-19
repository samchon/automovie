# src/templates/locomotion/walking/AutoMovieMotionHumanGait.ts#AutoMovieMotionHumanGait.stroll

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls walk with the action context carrying the authored route merged with the HUMAN_GAIT_STROLL row, returning the prepared walk result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

stroll only overlays the fixed data values of HUMAN_GAIT_STROLL on the caller params and delegates to walk, which routes through prepareWalk and performTravel without computing any stride or pose here.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanGait.stroll declares: Calls walk with the action context carrying the authored route merged with the HUMAN_GAIT_STROLL row, returning the prepared walk result. The public SDK feature cases in packages/motions/src/executable/cases/feature/gaitFeatures.ts ("tiptoe", "stroll", "hurry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

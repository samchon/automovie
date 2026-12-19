# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.defend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes avoiding or meeting a placed strike with authored reaction clock, limb offers, foot recovery and cut table; the compiler solves the defence.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playDefend, which validates the anchored target and writes literal clearance distances, check angles and reach targets from the authored kind and region, without computing the defence path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.defend` keeps its promise: Composes avoiding or meeting a placed strike with authored reaction clock, limb offers, foot recovery and cut table; the compiler solves the defence. The namespace SDK cases in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

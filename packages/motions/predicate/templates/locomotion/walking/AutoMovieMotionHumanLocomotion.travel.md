# src/templates/locomotion/walking/AutoMovieMotionHumanLocomotion.ts#AutoMovieMotionHumanLocomotion.travel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind the whole ground path to stepLocomote between move and hold, keeping the wait outside travel.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanLocomotion.travel binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Bind the whole ground path to stepLocomote between move and hold, keeping the wait outside travel. The public SDK feature cases in packages/motions/src/executable/cases/feature/locomotionFeatures.ts ("travel", "navigate", "turnInPlace") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

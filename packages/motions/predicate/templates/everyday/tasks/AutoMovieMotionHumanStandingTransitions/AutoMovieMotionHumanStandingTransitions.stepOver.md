# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared step over a fixed obstacle from src/internal/standing-transitions/standingStepOver.ts#standingStepOver for the entered standing performer, obstacle, lead choice, manner and optional landing surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.stepOver calls standingStepOver, which emits the lead and trail foot transport, clearance and landing declarations from obstacle affordances; the Motion compiler solves both feet and balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `crosses a fixed kerb one foot at a time and swaps the lead foot` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts` stages a fixed kerb ahead and drives `AutoMovieMotionHumanStandingTransitions.stepOver`, verifying leadToeOff/leadContact/trailToeOff/trailContact ordering, the standing end and stand/walk cuts opening at trailContact, left/right lead options choosing which foot swings while the other bears, and a kerb beyond leg reach refused on reach.

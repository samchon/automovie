# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared step over a fixed obstacle from src/internal/standing-transitions/standingStepOver.ts#standingStepOver for the entered standing performer, obstacle, lead choice, manner and optional landing surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.stepOver calls standingStepOver, which emits the lead and trail foot transport, clearance and landing declarations from obstacle affordances; the Motion compiler solves both feet and balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStandingTransitions.stepOver` steps over a fixed kerb one foot at a time, lifting and landing the chosen lead foot before the trail foot, ending standing with stand and walk cuts opening at `trailContact` and refusing an obstacle beyond reach; its test `crosses a fixed kerb one foot at a time and swaps the lead foot` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.test.ts` verifies the four-event order, standing end and cuts, left/right lead options choosing the swinging foot while the other bears, and the reach refusal for a distant kerb.

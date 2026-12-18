# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared step over a fixed obstacle from src/internal/standing-transitions/standingStepOver.ts#standingStepOver for the entered standing performer, obstacle, lead choice, manner and optional landing surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.stepOver calls standingStepOver, which emits the lead and trail foot transport, clearance and landing declarations from obstacle affordances; the Motion compiler solves both feet and balance.

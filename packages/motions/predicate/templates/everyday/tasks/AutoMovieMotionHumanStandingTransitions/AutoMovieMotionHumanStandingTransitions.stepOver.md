# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared step over a fixed obstacle from src/internal/standing-transitions/standingStepOver.ts#standingStepOver for the entered standing performer, obstacle, lead choice, manner and optional landing surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.stepOver calls standingStepOver, which emits the lead and trail foot transport, clearance and landing declarations from obstacle affordances; the Motion compiler solves both feet and balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanStandingTransitions.stepOver declares stepping over a fixed kerb or hurdle and settling both feet beyond it with leadToeOff, leadContact, trailToeOff and trailContact events; no valid public SDK feature-promise test currently exercises it, so its promise and shared-law checks remain open.

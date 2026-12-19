# src/templates/everyday/tasks/AutoMovieMotionHumanStandingTransitions.ts#AutoMovieMotionHumanStandingTransitions.stepOver

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared step over a fixed obstacle from src/internal/standing-transitions/standingStepOver.ts#standingStepOver for the entered standing performer, obstacle, lead choice, manner and optional landing surface.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanStandingTransitions.stepOver calls standingStepOver, which emits the lead and trail foot transport, clearance and landing declarations from obstacle affordances; the Motion compiler solves both feet and balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanStandingTransitions.stepOver declares: Returns the prepared step over a fixed obstacle from src/internal/standing-transitions/standingStepOver.ts#standingStepOver for the entered standing performer, obstacle, lead choice, manner and optional landing surface. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

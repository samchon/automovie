# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanTouch.touch with kind "pat" and palm effector for the authored target, hand, count, hold and manner, returning the touch template's prepared action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.patSurface composes the touch template by forwarding the authored parameters and fixed kind/effector tags; the Motion compiler solves the palm approach, repeated contacts and release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.patSurface declares: Delegates to AutoMovieMotionHumanTouch.touch with kind "pat" and palm effector for the authored target, hand, count, hold and manner, returning the touch template's prepared action. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

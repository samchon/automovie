# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanTouch.touch with kind "pat" and palm effector for the authored target, hand, count, hold and manner, returning the touch template's prepared action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.patSurface composes the touch template by forwarding the authored parameters and fixed kind/effector tags; the Motion compiler solves the palm approach, repeated contacts and release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `repeats open-palm pats with the requested hand, count and hold` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` drives `AutoMovieMotionHumanEveryday.patSurface` on a sternum target, verifying ready/strokeStart/strokeEnd/relax ordering, the chosen right hand moving to the surface while the free left hand stays at entry, more pats and a longer hold taking more time, the left-hand option moving the left arm instead, and a zero count refused as a parameter on stages.

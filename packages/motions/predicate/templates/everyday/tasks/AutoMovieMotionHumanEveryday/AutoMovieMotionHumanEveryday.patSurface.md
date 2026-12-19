# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.patSurface

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Delegates to AutoMovieMotionHumanTouch.touch with kind "pat" and palm effector for the authored target, hand, count, hold and manner, returning the touch template's prepared action.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.patSurface composes the touch template by forwarding the authored parameters and fixed kind/effector tags; the Motion compiler solves the palm approach, repeated contacts and release.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanEveryday.patSurface` pats a reachable target with the open palm chosen by the author, repeating the authored count and hold while keeping the entered stance and refusing a nonpositive count; its test `repeats open-palm pats with the requested hand, count and hold` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts` verifies ready/strokeStart/strokeEnd/relax ordering, right-hand movement to the sternum while the left arm stays at entry, longer timing for more pats and a longer hold, left-hand option movement, and the zero-count refusal on stages.

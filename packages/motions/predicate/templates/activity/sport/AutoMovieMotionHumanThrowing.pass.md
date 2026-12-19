# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the deliver and release phases with a custody launch swinging through the authored release frame and follow distance, then an open hand; the compiler solves the arm swing and ball release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase durations from authored deliver and recover, a velocity aim and world-frame swing point, follow metres and flat hand shape, without computing the arm or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanThrowing.pass` keeps its promise: Composes the deliver and release phases with a custody launch swinging through the authored release frame and follow distance, then an open hand; the compiler solves the arm swing and ball release. The namespace SDK cases in `packages/motions/src/executable/cases/feature/throwFeatures.ts` (throw-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

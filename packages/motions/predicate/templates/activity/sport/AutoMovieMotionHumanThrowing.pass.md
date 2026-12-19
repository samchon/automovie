# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.pass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the deliver and release phases with a custody launch swinging through the authored release frame and follow distance, then an open hand; the compiler solves the arm swing and ball release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase durations from authored deliver and recover, a velocity aim and world-frame swing point, follow metres and flat hand shape, without computing the arm or ball motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.pass: Composes the deliver and release phases with a custody launch swinging through the authored release frame and follow distance, then an open hand; the compiler solves the arm swing and ball release. It promises the held ball let go at `release` through the authored release frame. The feature case `throw-pass` in `packages/motions/src/executable/cases/feature/throwFeatures.ts` passes the ball held in the right hand with a release at { -0.2, 1.2, 0.35 } and a 5 m/s forward, 1 m/s upward velocity, and requires `release` before the film end, the ball's centre within the site tolerance of the release place at `release`, and the right hand gripping the ball at the film start and not at the film end.

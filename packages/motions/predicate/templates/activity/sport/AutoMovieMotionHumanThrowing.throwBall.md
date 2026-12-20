# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A staged delivery aims the ball at a target with a specified elevation and opens the throwing hand on release.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compiler solves the speed. The caller supplies the style through swing stages and phase lengths.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

A staged delivery aims the ball at a target with a specified elevation and opens the throwing hand on release. It promises a ball gripped in the throwing hand until the release and let go by the end, in each style. The feature cases `throw-overarm`, `throw-underarm` and `throw-toss` in `packages/motions/src/executable/cases/feature/throwFeatures.ts` throw a ball held in the right hand at a chest-height mark 5.5 m, 3.5 m and 2 m ahead and require `release` before the film end, the right hand gripping the ball at the film start, and no grip on it at the film end.

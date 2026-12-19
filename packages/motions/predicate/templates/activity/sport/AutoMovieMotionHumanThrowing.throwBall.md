# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the styled sports-ball throw with release angle and wrist scatter from skill through the throw template; the compiler solves the release and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Creates a literal world target transform at the authored point with identity rotation and dominant-hand side default, then forwards ball, style and target to playThrow, without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.throwBall: Composes the styled sports-ball throw with release angle and wrist scatter from skill through the throw template; the compiler solves the release and ball flight. It promises a ball gripped in the throwing hand until the release and let go by the end, in each style. The feature cases `throw-overarm`, `throw-underarm` and `throw-toss` in `packages/motions/src/executable/cases/feature/throwFeatures.ts` throw a ball held in the right hand at a chest-height mark 5.5 m, 3.5 m and 2 m ahead and require `release` before the film end, the right hand gripping the ball at the film start, and no grip on it at the film end.

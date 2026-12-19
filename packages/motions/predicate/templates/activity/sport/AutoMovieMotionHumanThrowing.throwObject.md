# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the wind-up, delivery, release and recovery of a held or implemented throw by delegating to the windmill or styled throw template; the compiler solves the throw and launch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a literal delivery record with target through strikeTarget, dominant or holder side rule, prop, angle, attitude and implement fields, style from authored options, then selects playWindmill or playThrow without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.throwObject: Composes the wind-up, delivery, release and recovery of a held or implemented throw by delegating to the windmill or styled throw template; the compiler solves the throw and launch. It promises a held prop let go at `release` toward the target, both feet planted except in the windmill, which strides. The feature cases `throw-object-overarm` and `throw-object-windmill` in `packages/motions/src/executable/cases/feature/throwFeatures.ts` throw the ball held in the right hand at a chest-height mark 4 m ahead and require `release` before the film end, the right hand gripping the ball at the film start and not at the film end; the overarm throw keeps each sole within the slip tolerance of where it stood, and the windmill moves the hips along the floor by more than the site tolerance.

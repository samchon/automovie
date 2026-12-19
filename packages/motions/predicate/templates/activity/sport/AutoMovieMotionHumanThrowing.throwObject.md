# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the wind-up, delivery, release and recovery of a held or implemented throw by delegating to the windmill or styled throw template; the compiler solves the throw and launch.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds a literal delivery record with target through strikeTarget, dominant or holder side rule, prop, angle, attitude and implement fields, style from authored options, then selects playWindmill or playThrow without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.throwObject: Composes the wind-up, delivery, release and recovery of a held or implemented throw by delegating to the windmill or styled throw template; the compiler solves the throw and launch. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("throwing throwObject prepares the authored style") exercises `AutoMovieMotionHumanThrowing.throwObject` directly and asserts that throwing throwObject prepares the authored style.

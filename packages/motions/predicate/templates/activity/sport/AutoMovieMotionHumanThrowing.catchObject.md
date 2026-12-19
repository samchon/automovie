# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges the literal paired-hands list left and right into the authored params and forwards to AutoMovieMotionHumanCourt.stageCatch, without computing the catch.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.catchObject: Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("throwing catchObject refuses an unresolvable launch anchor") exercises `AutoMovieMotionHumanThrowing.catchObject` directly and asserts that throwing catchObject refuses an unresolvable launch anchor.

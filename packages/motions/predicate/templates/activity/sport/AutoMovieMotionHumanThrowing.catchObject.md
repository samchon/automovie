# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges the literal paired-hands list left and right into the authored params and forwards to AutoMovieMotionHumanCourt.stageCatch, without computing the catch.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanThrowing.catchObject: Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption. It promises both palms on a launched ball out of its flight, and refuses a launch that was never placed. The feature case `throw-catch-paired` in `packages/motions/src/executable/cases/feature/throwFeatures.ts` catches a partner's chest pass anchored `pass` 2.5 m away at its 0.42 s intercept and requires the passer's `release` before the catch's `contact` and `secured`, and both hands in contact with the ball at `secured`; the case `throw-catch-unplaced` requires a catch of the unplaced anchor `delivery` to be refused on `partner` with that value.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges the literal paired-hands list left and right into the authored params and forwards to AutoMovieMotionHumanCourt.stageCatch, without computing the catch.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanThrowing.catchObject` keeps its promise: Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption. The namespace SDK cases in `packages/motions/src/executable/cases/feature/throwFeatures.ts` (throw-*) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

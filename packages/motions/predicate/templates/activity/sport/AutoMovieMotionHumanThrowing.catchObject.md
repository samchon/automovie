# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.catchObject

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-palm reception of the launched ball by delegating to the court stage-catch template; the compiler solves the intercept, paired grip and absorption.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Merges the literal paired-hands list left and right into the authored params and forwards to AutoMovieMotionHumanCourt.stageCatch, without computing the catch.

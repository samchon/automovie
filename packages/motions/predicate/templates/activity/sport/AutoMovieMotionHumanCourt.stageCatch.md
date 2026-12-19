# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.stageCatch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a one-hand or paired-palm reception of a launched ball with an approach phase and contact hold over the incoming flight; the compiler solves the intercept, grip and give.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playStageCatch, which builds a literal flight request, chooses the one-hand or paired intercept primitive and writes a 1.15 s contact phase and cut tables, without solving the catch.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.stageCatch: Composes a one-hand or paired-palm reception of a launched ball with an approach phase and contact hold over the incoming flight; the compiler solves the intercept, grip and give. The concrete case `catch-two-palms` in `packages/motions/src/executable/cases/feature/catchFeatures.ts` exercises `AutoMovieMotionHumanCourt.stageCatch` through the public motion composition.

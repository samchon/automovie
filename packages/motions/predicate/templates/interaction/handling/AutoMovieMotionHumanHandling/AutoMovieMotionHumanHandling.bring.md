# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes each hand's held prop site reaching its target frame together by the longest aimed reach, holds for the authored seconds and keeps each prop with its hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-handling/prepareHumanSiteBring.ts#prepareHumanSiteBring`, which maps the authored `hands` record into per-side arm goals, custody carry operands, aimed phases and a longest-of duration declaration bound to `SITE_BRING`. The Motion compiler solves the reach, hold and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.bring: Motion template. It composes each hand's held prop site reaching its target frame together by the longest aimed reach, holds for the authored seconds and keeps each prop with its hand. The concrete case `handling-bring-needle-tips` in `packages/motions/src/executable/cases/feature/bringFeatures.ts` exercises `AutoMovieMotionHumanHandling.bring` through the public motion composition.

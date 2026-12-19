# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes each hand's held prop site reaching its target frame together by the longest aimed reach, holds for the authored seconds and keeps each prop with its hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-handling/prepareHumanSiteBring.ts#prepareHumanSiteBring`, which maps the authored `hands` record into per-side arm goals, custody carry operands, aimed phases and a longest-of duration declaration bound to `SITE_BRING`. The Motion compiler solves the reach, hold and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHandling.bring` keeps its promise: Motion template. It composes each hand's held prop site reaching its target frame together by the longest aimed reach, holds for the authored seconds and keeps each prop with its hand. The SDK test coverage in `packages/motions/src/executable/cases/feature/bringFeatures.ts` (handling-bring-needle-tips) and `packages/motions/src/executable/cases/feature/writingFeatures.ts` (handling-write-stroke) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

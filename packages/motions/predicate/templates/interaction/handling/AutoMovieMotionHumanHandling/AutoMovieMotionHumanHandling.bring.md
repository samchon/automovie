# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.bring

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes each hand's held prop site reaching its target frame together by the longest aimed reach, holds for the authored seconds and keeps each prop with its hand.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/prop-handling/prepareHumanSiteBring.ts#prepareHumanSiteBring`, which maps the authored `hands` record into per-side arm goals, custody carry operands, aimed phases and a longest-of duration declaration bound to `SITE_BRING`. The Motion compiler solves the reach, hold and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.bring: Motion template. It composes each hand's held prop site reaching its target frame together by the longest aimed reach, holds for the authored seconds and keeps each prop with its hand. The feature case `handling-bring-needle-tips` in `packages/motions/src/executable/cases/feature/bringFeatures.ts` has an average performer stand 0.3 s and pick up two stock knitting needles from benches on either side by their `grip`, each aimed tip-first along the forearm. It then plays `bring` with each needle's `tip` brought to its own world frame: the left tip to a crossing point before the chest at elbow height, turned -45° about the vertical, and the right tip to a point beside it, turned +45°, with a 0.5 s hold. It requires each tip to meet its authored point within the site tolerance at `brought` and at the film's end.

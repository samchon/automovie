# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a vacuum head's rigid course with one handle grip, ready, far and recovered poses and stroke/recover phases, decisive at `forward`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/floor-cleaning/prepareHumanVacuum.ts#prepareHumanVacuum`, which supplies the single handle side and site and family/event names to `prepareHumanCleaningStroke`; the helper builds literal holder, phase and pose declarations on the precompiled `CLEANING_STROKE` template. The Motion compiler solves the handle, hand and floor course.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.vacuum` keeps its promise: Motion template. It composes a vacuum head's rigid course with one handle grip, ready, far and recovered poses and stroke/recover phases, decisive at `forward`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

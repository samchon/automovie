# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.vacuum

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a vacuum head's rigid course with one handle grip, ready, far and recovered poses and stroke/recover phases, decisive at `forward`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/floor-cleaning/prepareHumanVacuum.ts#prepareHumanVacuum`, which supplies the single handle side and site and family/event names to `prepareHumanCleaningStroke`; the helper builds literal holder, phase and pose declarations on the precompiled `CLEANING_STROKE` template. The Motion compiler solves the handle, hand and floor course.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.vacuum: Motion template. It composes a vacuum head's rigid course with one handle grip, ready, far and recovered poses and stroke/recover phases, decisive at `forward`. The harness case `tool-vacuum` in `packages/motions/src/executable/cases/toolUtensilCases.ts` plays `vacuum` with a stock mop taken by its `upperGrip` in the right hand and judges only the standard everyday verdicts, foot slip and joint range. No case reads a promise of the vacuum itself: it enters with the handle already held, the prop then lies where the entry grasp puts it, and no public staging makes that pose the stroke's `ready` pose, which the course must begin from. Its pass is unmeasured.

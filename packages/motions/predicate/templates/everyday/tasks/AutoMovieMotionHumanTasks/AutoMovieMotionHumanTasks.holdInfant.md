# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.holdInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared infant cradle from src/internal/physical-care/cradleInfant.ts#cradleInfant for the held infant, carrying hand, approach and hold seconds and optional sway, composing the cradle reach, support and rocking declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.holdInfant delegates to cradleInfant, which declares the support hand's cradle contact, persistent hold and optional sway from parameters; the Motion compiler solves the arm, caretaker pose and rocking.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `cradles the held infant through its approach and hold and keeps the grip` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts` stages a held infant in the right hand and drives `AutoMovieMotionHumanTasks.holdInfant` with approachSeconds, holdSeconds and sway, checking held and relax cues and total end, the right-hand prop grip persisting through the end, the relaxed any-cut window, a no-sway plan keeping timings while changing tracks, a shorter plan ending earlier, and an unheld infant refused as participant.

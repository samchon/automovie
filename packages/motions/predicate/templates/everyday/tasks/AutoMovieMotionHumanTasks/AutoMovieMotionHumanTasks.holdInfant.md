# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.holdInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared infant cradle from src/internal/physical-care/cradleInfant.ts#cradleInfant for the held infant, carrying hand, approach and hold seconds and optional sway, composing the cradle reach, support and rocking declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.holdInfant delegates to cradleInfant, which declares the support hand's cradle contact, persistent hold and optional sway from parameters; the Motion compiler solves the arm, caretaker pose and rocking.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTasks.holdInfant` brings an already held infant into the carrying arm's crook over `approachSeconds`, rocks it for `holdSeconds` when `sway` is authored, keeps the carrying grip through `relax` and refuses an unheld infant; its test `cradles the held infant through its approach and hold and keeps the grip` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts` verifies held and relax cues and end, right-hand grip persistence, the relaxed any-cut window, equal timing with changed tracks when sway is omitted, a shorter plan and the participant refusal.

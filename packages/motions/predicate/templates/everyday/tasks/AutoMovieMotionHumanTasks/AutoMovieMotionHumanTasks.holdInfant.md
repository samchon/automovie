# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.holdInfant

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared infant cradle from src/internal/physical-care/cradleInfant.ts#cradleInfant for the held infant, carrying hand, approach and hold seconds and optional sway, composing the cradle reach, support and rocking declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.holdInfant delegates to cradleInfant, which declares the support hand's cradle contact, persistent hold and optional sway from parameters; the Motion compiler solves the arm, caretaker pose and rocking.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test


AutoMovieMotionHumanTasks.holdInfant declares bringing a held infant into the elbow crook and rocking it with the support hand meeting the infant at held; no valid public SDK feature-promise test currently exercises it, so its promise and shared-law checks remain open.

# src/templates/everyday/tasks/AutoMovieMotionHumanRest.ts#AutoMovieMotionHumanRest.rest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared own-body hand rest from src/internal/rest-placement/rest.ts#rest for the authored hand rest places and hold, composing the arm reach and hold declarations for the Motion compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanRest.rest delegates to restPlacementRest, which emits the hand rest targets, contact declarations and timing from authored parameters; the Motion compiler solves the arms.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanRest.rest declares: Returns the prepared own-body hand rest from src/internal/rest-placement/rest.ts#rest for the authored hand rest places and hold, composing the arm reach and hold declarations for the Motion compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/faceRestFeatures.ts ("habit", "rest") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

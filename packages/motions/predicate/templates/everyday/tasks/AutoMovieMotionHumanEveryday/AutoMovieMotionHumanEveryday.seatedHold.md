# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated turn-hold-return from src/internal/everyday/everydaySeatedHold.ts#everydaySeatedHold for the seated performer, authored rise, hold and fall seconds, optional yaw, tilt and gaze.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.seatedHold delegates to everydaySeatedHold, which composes the posed action declaration on the entered seat through Motion compiler primitives; it computes no turn angles or seat fit.

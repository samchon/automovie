# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.seatedHold

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared seated turn-hold-return from src/internal/everyday/everydaySeatedHold.ts#everydaySeatedHold for the seated performer, authored rise, hold and fall seconds, optional yaw, tilt and gaze.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.seatedHold delegates to everydaySeatedHold, which composes the posed action declaration on the entered seat through Motion compiler primitives; it computes no turn angles or seat fit.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.seatedHold declares: Returns the prepared seated turn-hold-return from src/internal/everyday/everydaySeatedHold.ts#everydaySeatedHold for the seated performer, authored rise, hold and fall seconds, optional yaw, tilt and gaze. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts ("crouch prepares its requested balance at the named hold", "a shoulder glance recruits the trunk beyond the ordinary look field", "seated hold shares the turn and return cues and refuses a standing entry") exercises this behavior through the public SDK and checks the compiled result.

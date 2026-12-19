# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the over-shoulder orienting look from src/internal/everyday/everydayLook.ts#everydayLook by fixing recruit to "trunk" for the authored target, cue and manner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.overShoulderGlance delegates to everydayLook with the trunk recruit choice, which composes the orienting look declaration through Motion compiler primitives; it computes no gaze recruitment.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.overShoulderGlance declares: Returns the over-shoulder orienting look from src/internal/everyday/everydayLook.ts#everydayLook by fixing recruit to "trunk" for the authored target, cue and manner. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts ("crouch prepares its requested balance at the named hold", "a shoulder glance recruits the trunk beyond the ordinary look field", "seated hold shares the turn and return cues and refuses a standing entry") exercises this behavior through the public SDK and checks the compiled result.

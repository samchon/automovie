# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared orienting look from src/internal/everyday/everydayLook.ts#everydayLook for the authored target, recruit, cue and duration, passing ATTENDED_FIELD as the quiet-eye field.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.look calls everydayLook with the ATTENDED_FIELD declaration data, composing the gaze and reaction declarations through Motion compiler primitives; the compiler solves eyes, head and trunk.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.look declares: Returns the prepared orienting look from src/internal/everyday/everydayLook.ts#everydayLook for the authored target, recruit, cue and duration, passing ATTENDED_FIELD as the quiet-eye field. The public SDK feature cases in packages/motions/src/executable/cases/feature/gazeFeatures.ts ("gaze-look-refuses-unseen-target", "look", "aimed"); packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts ("crouch prepares its requested balance at the named hold", "a shoulder glance recruits the trunk beyond the ordinary look field", "seated hold shares the turn and return cues and refuses a standing entry") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

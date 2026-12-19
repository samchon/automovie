# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the rescuer's initial two-palm placement from src/internal/physical-care/placeCprHands.ts#placeCprHands for the kneeling entry, left and right palm frames and reach and hold seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.cprReach delegates to placeCprHands, which emits the two-arm reach goals, palm contacts and trunk-lean declarations from parameters; the Motion compiler solves the lean and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTasks.cprReach declares: Returns the rescuer's initial two-palm placement from src/internal/physical-care/placeCprHands.ts#placeCprHands for the kneeling entry, left and right palm frames and reach and hold seconds. The public SDK test packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanTasks.test.ts ("tasks work craft plans", "held tool strokes", "refuses missing sites, collapsed pulls and simultaneous digit keys") exercises this behavior through the public SDK and checks the compiled result.

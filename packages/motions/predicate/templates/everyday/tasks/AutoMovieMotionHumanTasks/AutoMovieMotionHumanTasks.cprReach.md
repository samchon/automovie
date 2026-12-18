# src/templates/everyday/tasks/AutoMovieMotionHumanTasks.ts#AutoMovieMotionHumanTasks.cprReach

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the rescuer's initial two-palm placement from src/internal/physical-care/placeCprHands.ts#placeCprHands for the kneeling entry, left and right palm frames and reach and hold seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanTasks.cprReach delegates to placeCprHands, which emits the two-arm reach goals, palm contacts and trunk-lean declarations from parameters; the Motion compiler solves the lean and contacts.

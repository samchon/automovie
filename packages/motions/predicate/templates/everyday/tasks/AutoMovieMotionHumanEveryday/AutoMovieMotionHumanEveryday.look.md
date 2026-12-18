# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.look

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared orienting look from src/internal/everyday/everydayLook.ts#everydayLook for the authored target, recruit, cue and duration, passing ATTENDED_FIELD as the quiet-eye field.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.look calls everydayLook with the ATTENDED_FIELD declaration data, composing the gaze and reaction declarations through Motion compiler primitives; the compiler solves eyes, head and trunk.

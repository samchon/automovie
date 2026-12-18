# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.kneel

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared kneel, hold and optional rise from src/internal/everyday/everydayKneel.ts#everydayKneel for the authored knee support, kneeling style and hold.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.kneel calls everydayKneel, which composes the kneeling phases and lowered support declarations through Motion compiler primitives; all support fitting is left to the compiler.

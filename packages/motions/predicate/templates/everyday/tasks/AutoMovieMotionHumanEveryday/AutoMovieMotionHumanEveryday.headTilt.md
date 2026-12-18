# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.headTilt

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared lateral head tilt from src/internal/everyday/everydayHeadTilt.ts#everydayHeadTilt for the authored roll, duration, carrier and manner, composing the rise, hold and return declarations for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.headTilt delegates to everydayHeadTilt, which builds the authored single-direction look-tilt phases and goal declarations with cited conversational data; no tilt angle or blend is computed locally.

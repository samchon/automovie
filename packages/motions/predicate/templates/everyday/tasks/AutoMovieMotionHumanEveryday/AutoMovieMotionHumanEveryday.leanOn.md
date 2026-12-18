# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.leanOn

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared standing lean on a wall or counter from src/internal/everyday/everydayLeanOn.ts#everydayLeanOn for the authored effector, contact frame, inclination and approach, hold and recovery lengths.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.leanOn calls everydayLeanOn, which builds the support contact and lean declarations from authored parameters; the Motion compiler fits the posture and bearing window.

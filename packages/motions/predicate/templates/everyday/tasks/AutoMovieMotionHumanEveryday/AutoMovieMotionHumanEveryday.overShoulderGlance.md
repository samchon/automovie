# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.overShoulderGlance

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the over-shoulder orienting look from src/internal/everyday/everydayLook.ts#everydayLook by fixing recruit to "trunk" for the authored target, cue and manner.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.overShoulderGlance delegates to everydayLook with the trunk recruit choice, which composes the orienting look declaration through Motion compiler primitives; it computes no gaze recruitment.

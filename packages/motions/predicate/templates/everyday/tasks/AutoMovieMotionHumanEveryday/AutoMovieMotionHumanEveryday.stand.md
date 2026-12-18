# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.stand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared quiet standing action from src/internal/everyday/everydayStand.ts#everydayStand for the authored hold, sway support and lateral side, composing the standing and sway declarations for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.stand calls everydayStand with the side, which emits the planted stance, pelvis settle and sway declarations from cited quiet-standing data; the Motion compiler computes the motion.

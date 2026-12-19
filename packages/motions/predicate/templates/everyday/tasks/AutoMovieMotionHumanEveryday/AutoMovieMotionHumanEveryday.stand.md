# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.stand

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared quiet standing action from src/internal/everyday/everydayStand.ts#everydayStand for the authored hold, sway support and lateral side, composing the standing and sway declarations for the compiler.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.stand calls everydayStand with the side, which emits the planted stance, pelvis settle and sway declarations from cited quiet-standing data; the Motion compiler computes the motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanEveryday.stand declares: Returns the prepared quiet standing action from src/internal/everyday/everydayStand.ts#everydayStand for the authored hold, sway support and lateral side, composing the standing and sway declarations for the compiler. The public SDK feature cases in packages/motions/src/executable/cases/feature/archeryFeatures.ts ("archery-nock", "nock", "archery-draw"); packages/motions/src/executable/cases/feature/bringFeatures.ts ("pickUp", "handling-bring-needle-tips", "stand") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

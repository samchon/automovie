# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.pinchChopsticks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held chopstick pair's pinch and reopening by carrying the pair and driving the index pad site with `handDriveHeld` at `pinched`, `opening` and `end`, decisive at `pinched`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanChopstickPinch.ts#prepareHumanChopstickPinch`, which only emits the custody carry and hand-drive declarations from the pair, side and index site bound to the precompiled `CHOPSTICK_PINCH` template. The Motion compiler solves the digit, hinge and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.pinchChopsticks: Motion template. It composes a held chopstick pair's pinch and reopening by carrying the pair and driving the index pad site with `handDriveHeld` at `pinched`, `opening` and `end`, decisive at `pinched`. The concrete case `tool-chopsticks` in `packages/motions/src/executable/cases/toolUtensilCases.ts` exercises `AutoMovieMotionHumanUtensilTasks.pinchChopsticks` through the public motion composition.

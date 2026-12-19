# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.pinchChopsticks

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held chopstick pair's pinch and reopening by carrying the pair and driving the index pad site with `handDriveHeld` at `pinched`, `opening` and `end`, decisive at `pinched`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/utensil-actions/prepareHumanChopstickPinch.ts#prepareHumanChopstickPinch`, which only emits the custody carry and hand-drive declarations from the pair, side and index site bound to the precompiled `CHOPSTICK_PINCH` template. The Motion compiler solves the digit, hinge and hand motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.pinchChopsticks: Motion template. It composes a held chopstick pair's pinch and reopening by carrying the pair and driving the index pad site with `handDriveHeld` at `pinched`, `opening` and `end`, decisive at `pinched`. The feature case `utensil-chopsticks` in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` has an average performer stand 0.3 seconds and take stock chopsticks by their `grip` in the right hand, where they lie on the bench beside it (`pickUp` with `lift: 0`, so the pair enters the pinch as staged). It then plays `pinchChopsticks` with the right hand and the `index` pad site, which rides the upper stick's `pinch` hinge, pinching over 0.3 seconds, dwelling 0.3 and opening over 0.4. It requires `pinched` to come no later than `opening`; the `index` site to move from the film's start to `pinched` by at least the shared site tolerance and to be back within it at the film's end; and the right hand to grip the chopsticks at the film's end. The action publishes no `start` or `end` event, so the film's bounds stand for them.

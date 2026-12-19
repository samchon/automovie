# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanCrankJack.ts#prepareHumanCrankJack`, which builds only the literal gripDrive handle target, hand surface, turn mechanism and instants bound to the precompiled `JACK_CRANK` template. The Motion compiler solves the hand, handle and load motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.crankJack: Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil crankJack refuses a missing staged jack handle") exercises `AutoMovieMotionHumanUtensilTasks.crankJack` directly and asserts that utensil crankJack refuses a missing staged jack handle.

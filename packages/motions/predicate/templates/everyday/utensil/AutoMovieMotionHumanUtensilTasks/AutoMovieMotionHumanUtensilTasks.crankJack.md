# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanCrankJack.ts#prepareHumanCrankJack`, which builds only the literal gripDrive handle target, hand surface, turn mechanism and instants bound to the precompiled `JACK_CRANK` template. The Motion compiler solves the hand, handle and load motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanUtensilTasks.crankJack` keeps its promise: Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`. The namespace SDK cases in `packages/motions/src/executable/cases/feature/utensilFeatures.ts` (utensil-snip) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

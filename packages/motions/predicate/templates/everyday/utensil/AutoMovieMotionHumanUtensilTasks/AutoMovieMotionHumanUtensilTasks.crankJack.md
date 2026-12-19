# src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.ts#AutoMovieMotionHumanUtensilTasks.crankJack

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/workshop-actions/prepareHumanCrankJack.ts#prepareHumanCrankJack`, which builds only the literal gripDrive handle target, hand surface, turn mechanism and instants bound to the precompiled `JACK_CRANK` template. The Motion compiler solves the hand, handle and load motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanUtensilTasks.crankJack: Motion template. It composes a free hand taking a jack's live handle and turning its hinge through a `gripDrive` operand with the authored signed angle and timing, decisive at `turned`. The public SDK test `packages/motions/src/templates/everyday/utensil/AutoMovieMotionHumanUtensilTasks.remaining.test.ts` ("utensil crankJack refuses a missing staged jack handle") calls `AutoMovieMotionHumanUtensilTasks.crankJack` with the right hand on the `handle` site of prop `jack` through a 30-degree stroke, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case cranks a staged jack, so the stroke itself is unmeasured.

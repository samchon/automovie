# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundryPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the laundry-load template as one `loadLaundry` play of a chain with the supplied parameters for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "loadLaundry", template: loadLaundry, params }` record, computing nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.loadLaundryPlaying: Motion template. It names the laundry-load template as one `loadLaundry` play of a chain with the supplied parameters for later compiler preparation. The feature case `household-load-laundry` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` plays the laundry load through `loadLaundryPlaying` after an average performer has picked up a stock cleaning cloth by its `grip`, and reads every promise on the action named `loadLaundry`: `loaded` no later than `released`, the cloth's `face` site on the receiving point (-0.15, 0.9, 0.4) m at `loaded`, the right hand gripping it at `loaded` and touching it no longer at the end of the film. The case finds those events only if the playing names the action `loadLaundry` and binds `loadLaundry` with the given params.

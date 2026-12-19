# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundryPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the laundry-load template as one `loadLaundry` play of a chain with the supplied parameters for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "loadLaundry", template: loadLaundry, params }` record, computing nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.loadLaundryPlaying: Motion template. It names the laundry-load template as one `loadLaundry` play of a chain with the supplied parameters for later compiler preparation. The public SDK test `packages/motions/src/templates/everyday/household/AutoMovieMotionHumanHousehold.test.ts` ("household loadLaundryPlaying returns a playing bound to loadLaundry") exercises `AutoMovieMotionHumanHousehold.loadLaundryPlaying` directly and asserts that household loadLaundryPlaying returns a playing bound to loadLaundry.

# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundryPlaying

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It names the laundry-load template as one `loadLaundry` play of a chain with the supplied parameters for later compiler preparation.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls no helper and returns the literal `{ name: "loadLaundry", template: loadLaundry, params }` record, computing nothing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanHousehold.loadLaundryPlaying` keeps its promise: Motion template. It names the laundry-load template as one `loadLaundry` play of a chain with the supplied parameters for later compiler preparation. The namespace SDK cases in `packages/motions/src/executable/cases/feature/householdFeatures.ts` (household-load-laundry, household-wash-dish, household-chop-on-board) and `packages/motions/src/executable/cases/feature/releaseFeatures.ts` (release-dropped-cup) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

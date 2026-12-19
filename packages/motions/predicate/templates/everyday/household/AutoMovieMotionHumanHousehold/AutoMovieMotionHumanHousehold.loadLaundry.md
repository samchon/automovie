# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held laundry bundle's placement through a `custodyPlace` onto a receiving frame, holding to the dwell and releasing the hand by the retract phase, decisive at `loaded`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/household-placement/prepareHumanLaundryLoad.ts#prepareHumanLaundryLoad`, which only builds the literal custodyPlace operand with base site, rest target and fixed freedom, and binds the authored cue lengths to the precompiled `LAUNDRY_LOAD` template. The Motion compiler solves the hand and bundle path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.loadLaundry: Motion template. It composes a held laundry bundle's placement through a `custodyPlace` onto a receiving frame, holding to the dwell and releasing the hand by the retract phase, decisive at `loaded`. The feature case `household-load-laundry` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` has an average performer stand 0.3 seconds, pick up a stock cleaning cloth from the bench beside the right hand by its `grip`, and play `loadLaundry` of it, through `loadLaundryPlaying`, with the right hand. The cloth's `face` is set on a receiving frame at (-0.15, 0.9, 0.4) m turned half round about X. It requires `loaded` to come no later than `released`, the cloth's `face` site to meet that point at `loaded`, the right hand to grip the cloth at `loaded`, and the hand to touch it no longer at the end of the film.

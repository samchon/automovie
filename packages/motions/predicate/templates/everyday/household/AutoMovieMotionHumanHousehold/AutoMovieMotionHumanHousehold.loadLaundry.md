# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held laundry bundle's placement through a `custodyPlace` onto a receiving frame, holding to the dwell and releasing the hand by the retract phase, decisive at `loaded`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The placement binds the base site to the receiving frame with fixed freedom. The clock separates first support, release and withdrawal. The caller supplies the final approach and hand withdrawal distances in metres.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.loadLaundry: Motion template. It composes a held laundry bundle's placement through a `custodyPlace` onto a receiving frame, holding to the dwell and releasing the hand by the retract phase, decisive at `loaded`. The feature case `household-load-laundry` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` has an average performer stand 0.3 seconds, pick up a stock cleaning cloth from the bench beside the right hand by its `grip`, and play `loadLaundry` of it, with the right hand. The cloth's `face` is set on a receiving frame at (-0.15, 0.9, 0.4) m turned half round about X. It requires `loaded` to come no later than `released`, the cloth's `face` site to meet that point at `loaded`, the right hand to grip the cloth at `loaded`, and the hand to touch it no longer at the end of the film.

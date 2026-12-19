# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.loadLaundry

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held laundry bundle's placement through a `custodyPlace` onto a receiving frame, holding to the dwell and releasing the hand by the retract phase, decisive at `loaded`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/household-placement/prepareHumanLaundryLoad.ts#prepareHumanLaundryLoad`, which only builds the literal custodyPlace operand with base site, rest target and fixed freedom, and binds the authored cue lengths to the precompiled `LAUNDRY_LOAD` template. The Motion compiler solves the hand and bundle path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.loadLaundry: Motion template. It composes a held laundry bundle's placement through a `custodyPlace` onto a receiving frame, holding to the dwell and releasing the hand by the retract phase, decisive at `loaded`. The public SDK test `packages/motions/src/templates/everyday/household/AutoMovieMotionHumanHousehold.test.ts` ("household loadLaundryPlaying returns a playing bound to loadLaundry") exercises `AutoMovieMotionHumanHousehold.loadLaundry` directly and asserts that household loadLaundryPlaying returns a playing bound to loadLaundry.

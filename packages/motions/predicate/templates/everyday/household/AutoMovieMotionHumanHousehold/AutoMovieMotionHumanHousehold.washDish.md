# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.washDish

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held sponge's scrubbing round trip through authored dish-frame poses—contact, far, contact and clear—using a `custodyMove` path with named scrubStart, scrubTurn, scrubEnd and end instants, decisive at `scrubStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/held-surface-actions/prepareHumanDishWash.ts#prepareHumanDishWash`, which emits only the literal path pose records and custodyMove declaration bound to the precompiled `DISH_WASH` template. The Motion compiler solves the sponge, hand and arm path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.washDish: Motion template. It composes a held sponge's scrubbing round trip through authored dish-frame poses—contact, far, contact and clear—using a `custodyMove` path with named scrubStart, scrubTurn, scrubEnd and end instants, decisive at `scrubStart`. The feature case `household-wash-dish` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` has an average performer stand 0.3 seconds, pick up a stock cleaning sponge from the bench beside the right hand by its `grip`, and play `washDish` with the right hand on a dish at (-0.15, 0.87, 0.35) m, scrubbing along the dish frame's Z from 0.04 m before its origin to 0.04 m past it and back. It requires `scrubStart`, `scrubTurn` and `scrubEnd` in that order, the sponge's `grip` site to move along the floor from `scrubStart` to `scrubTurn` by more than the film's refinement tolerance and to end the scrub within the shared site tolerance of where it began, and the right hand to grip the sponge at `scrubTurn` and at the end of the film.

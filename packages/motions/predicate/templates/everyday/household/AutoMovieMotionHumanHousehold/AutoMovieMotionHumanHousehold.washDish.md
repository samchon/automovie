# src/templates/everyday/household/AutoMovieMotionHumanHousehold.ts#AutoMovieMotionHumanHousehold.washDish

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a held sponge's scrubbing round trip through authored dish-frame poses—contact, far, contact and clear—using a `custodyMove` path with named scrubStart, scrubTurn, scrubEnd and end instants, decisive at `scrubStart`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/held-surface-actions/prepareHumanDishWash.ts#prepareHumanDishWash`, which emits only the literal path pose records and custodyMove declaration bound to the precompiled `DISH_WASH` template. The Motion compiler solves the sponge, hand and arm path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHousehold.washDish: Motion template. It composes a held sponge's scrubbing round trip through authored dish-frame poses—contact, far, contact and clear—using a `custodyMove` path with named scrubStart, scrubTurn, scrubEnd and end instants, decisive at `scrubStart`. The concrete case `household-wash-dish` in `packages/motions/src/executable/cases/feature/householdFeatures.ts` exercises `AutoMovieMotionHumanHousehold.washDish` through the public motion composition.

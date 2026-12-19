# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a grip-on handle, reach and sided choice, lift stages, raised and upright held-prop stages, and fixed phase lengths for taking a prop and bringing it to a carry, bound to the compiled pickup declaration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp`, which only emits phase records, `gripOn` operands with declared offset/place goals and sided wrappers, then binds them to the precompiled `PICK_UP` declaration. The Motion compiler solves the hand reach, lift, grip and prop path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.pickUp: Motion template. It composes a grip-on handle, reach and sided choice, lift stages, raised and upright held-prop stages, and fixed phase lengths for taking a prop and bringing it to a carry, bound to the compiled pickup declaration. The concrete case `carry-lift-two-hand` in `packages/motions/src/executable/cases/feature/carryingFeatures.ts` exercises `AutoMovieMotionHumanHandling.pickUp` through the public motion composition.

# src/templates/interaction/handling/AutoMovieMotionHumanHandling.ts#AutoMovieMotionHumanHandling.pickUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes a grip-on handle, reach and sided choice, lift stages, raised and upright held-prop stages, and fixed phase lengths for taking a prop and bringing it to a carry, bound to the compiled pickup declaration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/pickup/prepareHumanPickUp.ts#prepareHumanPickUp`, which only emits phase records, `gripOn` operands with declared offset/place goals and sided wrappers, then binds them to the precompiled `PICK_UP` declaration. The Motion compiler solves the hand reach, lift, grip and prop path.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanHandling.pickUp: Motion template. It composes a grip-on handle, reach and sided choice, lift stages, raised and upright held-prop stages, and fixed phase lengths for taking a prop and bringing it to a carry, bound to the compiled pickup declaration. The feature cases `handling-put-down-right` and `handling-put-down-left` in `packages/motions/src/executable/cases/feature/handlingFeatures.ts` have an average performer stand 0.3 s, then `pickUp` a side-handled carton from a table at (0, 0.8, 0.45) by the handle on the acting hand's side, then set it down. For the pickup they require the pickup's `gripClosed` to come before the set-down's `placed`, and the acting hand's grip on the carton to stay open from `gripClosed` until `placed`.

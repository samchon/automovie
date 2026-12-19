# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.blownKissSend

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the touch action with the `HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND` preset for an open palm sweeping forward from the lips, stopping at a stature-relative point; the preset is spread into the parameters before `playTouch` declares the reach, hold and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/touch-contact/playTouch.ts#playTouch` with the literal preset from `src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND.ts#HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND` (stature shares and a fixed hold). The primitive computes no position; the Motion compiler evaluates the proportion and solves the sweep.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTouch.blownKissSend` keeps its promise: Motion template. It composes the touch action with the `HUMAN_TOUCH_EMBLEM_BLOWN_KISS_SEND` preset for an open palm sweeping forward from the lips, stopping at a stature-relative point; the preset is spread into the parameters before `playTouch` declares the reach, hold and return layers. The SDK test coverage in `packages/motions/src/executable/cases/feature/touchFeatures.ts` (touch-blown-kiss) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

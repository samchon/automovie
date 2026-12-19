# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.blownKiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the touch action with the `HUMAN_TOUCH_EMBLEM_BLOWN_KISS` preset for a single right-fingertip tap on the lips and hold; the preset is merged into the parameters before `playTouch` declares the reach, tap and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

It calls `src/internal/touch-contact/playTouch.ts#playTouch` with the literal `HUMAN_TOUCH_EMBLEM_BLOWN_KISS` preset data and does no calculation; the Motion compiler solves the fingertip stroke, contact and timings.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTouch.blownKiss` keeps its promise: Motion template. It composes the touch action with the `HUMAN_TOUCH_EMBLEM_BLOWN_KISS` preset for a single right-fingertip tap on the lips and hold; the preset is merged into the parameters before `playTouch` declares the reach, tap and return layers. The SDK test coverage in `packages/motions/src/executable/cases/feature/touchFeatures.ts` (touch-blown-kiss) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

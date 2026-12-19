# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.handOnHeart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It composes the touch action with the `HUMAN_TOUCH_EMBLEM_HAND_ON_HEART` preset so the right palm holds on the left chest; the preset values are merged into the touch parameters before `playTouch` builds the reach, hold and return layers.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The only call is `src/internal/touch-contact/playTouch.ts#playTouch` with a literal parameter spread from `src/internal/hand-object-interaction/touch-presets/HUMAN_TOUCH_EMBLEM_HAND_ON_HEART.ts#HUMAN_TOUCH_EMBLEM_HAND_ON_HEART`; no calculation is made here, and the Motion compiler solves the touch motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTouch.handOnHeart` keeps its promise: Motion template. It composes the touch action with the `HUMAN_TOUCH_EMBLEM_HAND_ON_HEART` preset so the right palm holds on the left chest; the preset values are merged into the touch parameters before `playTouch` builds the reach, hold and return layers. The SDK test coverage in `packages/motions/src/executable/cases/feature/touchFeatures.ts` (touch-hand-on-heart) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

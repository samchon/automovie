# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines the reach, repeat stroke, hand shape or close, custody carry and optional balance kept primitives for touching a place with one or both hands; `src/internal/touch-contact/playTouch.ts#playTouch` builds the phases and layers and passes them to `src/internal/layered-action/performLayered.ts#performLayered` with `AutoMovieMotionCompiler.human`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playTouch` helper only maps authored touch data (`TOUCH_STROKES`, `HUMAN_TOUCH_EFFECTORS`) and target descriptors through `locateTouch`, `touchSpread` and `touchingHand` into operand declarations; the Motion compiler solves reach, stroke timing, contacts and refusals.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTouch.touch: Motion template. It combines the reach, repeat stroke, hand shape or close, custody carry and optional balance kept primitives for touching a place with one or both hands; `src/internal/touch-contact/playTouch.ts#playTouch` builds the phases and layers and passes them to `src/internal/layered-action/performLayered.ts#performLayered` with `AutoMovieMotionCompiler.human`. The public SDK test `packages/motions/src/templates/expression/reaction/AutoMovieMotionHumanReaction.test.ts` ("The stage fight") exercises `AutoMovieMotionHumanTouch.touch` directly and asserts that The stage fight.

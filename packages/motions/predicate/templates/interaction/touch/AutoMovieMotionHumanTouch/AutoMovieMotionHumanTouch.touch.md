# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.touch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines the reach, repeat stroke, hand shape or close, custody carry and optional balance kept primitives for touching a place with one or both hands; `src/internal/touch-contact/playTouch.ts#playTouch` builds the phases and layers and passes them to `src/internal/layered-action/performLayered.ts#performLayered` with `AutoMovieMotionCompiler.human`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playTouch` helper only maps authored touch data (`TOUCH_STROKES`, `HUMAN_TOUCH_EFFECTORS`) and target descriptors through `locateTouch`, `touchSpread` and `touchingHand` into operand declarations; the Motion compiler solves reach, stroke timing, contacts and refusals.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanTouch.touch: Motion template. It combines the reach, repeat stroke, hand shape or close, custody carry and optional balance kept primitives for touching a place with one or both hands; `src/internal/touch-contact/playTouch.ts#playTouch` builds the phases and layers and passes them to `src/internal/layered-action/performLayered.ts#performLayered` with `AutoMovieMotionCompiler.human`. The feature cases in `packages/motions/src/executable/cases/feature/touchFeatures.ts` play `touch` after a stand, and each requires `ready` to come no later than `relax`.
- `touch-self-fingertips-forehead`, `-sternum` and `-shoulderRight`: the right index tip holds on the region within the 0.06 m site radius and a 0.01 m pad from `ready` to `relax`.
- `touch-self-forehead-right-handed` and `-left-handed`: with no hand named, the dominant palm meets the forehead from `ready` to `relax`, and the other palm stays at least 0.15 m from it.
- `touch-self-forearm-presented`: the right palm meets the left forearm from `ready` to `relax`.
- `touch-partner-pat-shoulderLeft`, `-tap-shoulderLeft` and `-tap-shoulderRight`: on a partner 0.45 m ahead, the palm of the hand on the far side meets the partner's shoulder at `ready` and at `relax`.

The cases do not read the stroke count of a pat or a tap.

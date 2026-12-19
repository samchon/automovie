# src/templates/interaction/touch/AutoMovieMotionHumanTouch.ts#AutoMovieMotionHumanTouch.kiss

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. It combines the mouth's head-lean primitives with an aimed transport phase for a partner-region kiss, or the hand presentation and mouth approach for a hand kiss; `src/internal/kiss/playKiss.ts#playKiss` builds the phases and layers and calls `performLayered` or `performMutual`.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The `playKiss` helper and its subhelpers `bringMouth`, `timeKiss` and `playKissHand` only build declarations from `HUMAN_KISS_MOUTH`, the region and partner (`Trunk.head`, `Reach.arm`, `Meeting.share`); the Motion compiler solves lip and hand poses, timing and contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanTouch.kiss` keeps its promise: Motion template. It combines the mouth's head-lean primitives with an aimed transport phase for a partner-region kiss, or the hand presentation and mouth approach for a hand kiss; `src/internal/kiss/playKiss.ts#playKiss` builds the phases and layers and calls `performLayered` or `performMutual`. The SDK test coverage in `packages/motions/src/executable/cases/feature/touchFeatures.ts` (touch-kiss-cheek) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns command cue declarations or the refused caution from src/internal/motion-compiler/film/cues/placeOrderCues.ts#placeOrderCues for the authored orders; the Motion compiler builds the caution and execution words.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.orders calls the Motion compiler's placeOrderCues service and returns its schedule cues or findings unchanged; it calculates no command order timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.orders declares: Returns command cue declarations or the refused caution from src/internal/motion-compiler/film/cues/placeOrderCues.ts#placeOrderCues for the authored orders; the Motion compiler builds the caution and execution words. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

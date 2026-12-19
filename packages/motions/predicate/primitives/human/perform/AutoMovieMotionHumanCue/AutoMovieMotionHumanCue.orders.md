# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.orders

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns command cue declarations or the refused caution from src/internal/motion-compiler/film/cues/placeOrderCues.ts#placeOrderCues for the authored orders; the Motion compiler builds the caution and execution words.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanCue.orders calls the Motion compiler's placeOrderCues service and returns its schedule cues or findings unchanged; it calculates no command order timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCue.orders returns a command cue track sorted by execution time with each caution placed before its command. The public SDK test 'orders commands by execution time and places each caution before it, refusing an overlapped caution' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts verifies the ordered words and cautions, returned value equality, keeping commands before an overlapped caution and refusals at the caution path.

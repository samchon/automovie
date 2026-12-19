# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared one-place seated shift from src/internal/seated-transitions/seatedShift.ts#seatedShift for the seated entry, direction and authored seatOff, seatContact and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.shift delegates to seatedShift, which composes the unweight, scoot and reseat declarations over the current stationary seat; the Motion compiler fits the shifted seated motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanSeatedTransitions.shift` shifts the sitter one place along the current seat, keeping seat support continuous, using authored cue times or a measured duration that grows with distance and opening the rise cut at `seatContact`; its test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` verifies continuous seat support, shift family and decisive seatContact, authored cues, the rise cut, positive measured duration and longer duration for farther travel.

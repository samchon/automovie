# src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.ts#AutoMovieMotionHumanSeatedTransitions.shift

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Motion template. Returns the prepared one-place seated shift from src/internal/seated-transitions/seatedShift.ts#seatedShift for the seated entry, direction and authored seatOff, seatContact and total seconds.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanSeatedTransitions.shift delegates to seatedShift, which composes the unweight, scoot and reseat declarations over the current stationary seat; the Motion compiler fits the shifted seated motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `Preserve authored cues and chair support for seated continuations` in `packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanSeatedTransitions.test.ts` drives `AutoMovieMotionHumanSeatedTransitions.shift` with authored and omitted seconds, checking continuous seat support, family and decisive seatContact, authored seatOff and seatContact cue times, seatContact opening the rise cut, a positive measured duration for unstated seconds, and a farther shift taking longer than a shorter measured one.

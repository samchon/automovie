# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.defend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the waits, read, set, contact and release phase sequence for a defence against a placed strike; the compiler times and solves the response.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles fixed phase lengths from the input movement, recovery, outcome and the static DEFENCE_READING citation, without evaluating reaction time.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanWeapon.defend: Returns the waits, read, set, contact and release phase sequence for a defence against a placed strike; the compiler times and solves the response. The public SDK test `packages/motions/src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.test.ts` ("weapon defend declares the five defence phases in order") exercises `AutoMovieMotionHumanWeapon.defend` directly and asserts that weapon defend declares the five defence phases in order.

# src/primitives/human/authoring/hand/AutoMovieMotionHumanWeapon.ts#AutoMovieMotionHumanWeapon.defend

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns the waits, read, set, contact and release phase sequence for a defence against a placed strike; the compiler times and solves the response.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Assembles fixed phase lengths from the input movement, recovery, outcome and the static DEFENCE_READING citation, without evaluating reaction time.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanWeapon.defend` keeps its promise: Returns the waits, read, set, contact and release phase sequence for a defence against a placed strike; the compiler times and solves the response. No dedicated valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

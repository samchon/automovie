# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.unicycle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

A seated ride supports the pelvis while each ball of the foot follows its live pedal until action end.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.unicycle binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding unicycle refuses an unstaged unicycle"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.unicycle` through `AutoMovieCompiler.motion.prepare` without staging `unicycle` and verifies a refusal with a non-empty finding path naming `"unicycle"`. Staged unicycle playback is not exercised by this unit test.

# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Separate ski sites bear the soles as both hands take the tow grips under the declared pull.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.waterSki binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding waterSki refuses unstaged skis"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.waterSki` through `AutoMovieCompiler.motion.prepare` without staging `deck` and verifies a refusal with a non-empty finding path naming `"deck"`. Staged water-ski playback is not exercised by this unit test.

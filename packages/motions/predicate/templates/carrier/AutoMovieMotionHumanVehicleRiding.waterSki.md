# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls waterGlide with the authored params and literal towHeld cue name, reading no ski or boat state.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.waterSki: Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding waterSki refuses unstaged skis") exercises `AutoMovieMotionHumanVehicleRiding.waterSki` directly and asserts that vehicle riding waterSki refuses unstaged skis.

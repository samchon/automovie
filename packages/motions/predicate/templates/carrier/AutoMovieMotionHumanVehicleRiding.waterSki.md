# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls waterGlide with the authored params and literal towHeld cue name, reading no ski or boat state.

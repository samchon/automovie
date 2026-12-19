# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.waterSki

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Calls waterGlide with the authored params and literal towHeld cue name, reading no ski or boat state.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanVehicleRiding.waterSki: Composes a deck glide with both hands taking the tow handle through waterGlide and CARRIED_GLIDE; the compiler solves the towed stance and grips. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` ("vehicle riding waterSki refuses unstaged skis") calls `AutoMovieMotionHumanVehicleRiding.waterSki` with the feet and grips on sites of prop `deck` and a 120 N pull toward prop `boat`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case skis on staged skis, so the ride itself is unmeasured.

# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines a single riding phase with a stand-on-carrier operation and renamed end cue through CARRIER_STAND; the compiler solves the balanced deck ride.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal duration and end cue name into the phase record and forwards the carrier and sway settings, without reading deck motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMovingSupport.ride: Combines a single riding phase with a stand-on-carrier operation and renamed end cue through CARRIER_STAND; the compiler solves the balanced deck ride. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` ("moving support ride refuses an unstaged moving deck") calls `AutoMovieMotionHumanMovingSupport.ride` on carrier `deck` for 1.5 seconds in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged moving deck, so the ride itself is unmeasured.

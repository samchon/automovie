# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Stand on the named carrier with independent upper-body overlays. A continuation at rideEnd keeps the stance foot.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMovingSupport.ride binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Stand on the named carrier with independent upper-body overlays. A continuation at rideEnd keeps the stance foot. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` ("moving support ride refuses an unstaged moving deck") calls `AutoMovieMotionHumanMovingSupport.ride` on carrier `deck` for 1.5 seconds in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case rides a staged moving deck, so the ride itself is unmeasured.

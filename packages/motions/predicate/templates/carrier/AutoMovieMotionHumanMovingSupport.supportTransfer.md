# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The leading foot meets its live destination at lead, the other at boarded. Keep both planted during the settling interval before continuing on the carrier.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMovingSupport.supportTransfer binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The leading foot meets its live destination at lead, the other at boarded. Keep both planted during the settling interval before continuing on the carrier. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` ("moving support supportTransfer refuses an unstaged destination deck") calls `AutoMovieMotionHumanMovingSupport.supportTransfer` leading with the left foot onto the `leftFoot` and `rightFoot` sites of prop `deck`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the call throws an error whose message contains "no prop named deck". The template throws here instead of returning a refusal. No case transfers onto a staged deck, so the transfer itself is unmeasured.

# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines lift, lead, boarded phases with one board operation and transfer cuts through CARRIER_BOARDING; the compiler solves the deck transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase durations from approach, transfer and settle and forwards authored support destinations and rail hands, without computing foot placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMovingSupport.supportTransfer: Combines lift, lead, boarded phases with one board operation and transfer cuts through CARRIER_BOARDING; the compiler solves the deck transfer. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` ("moving support supportTransfer refuses an unstaged destination deck") calls `AutoMovieMotionHumanMovingSupport.supportTransfer` leading with the left foot onto the `leftFoot` and `rightFoot` sites of prop `deck`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the call throws an error whose message contains "no prop named deck". The template throws here instead of returning a refusal. No case transfers onto a staged deck, so the transfer itself is unmeasured.

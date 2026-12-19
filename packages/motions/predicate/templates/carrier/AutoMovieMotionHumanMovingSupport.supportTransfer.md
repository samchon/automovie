# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines lift, lead, boarded phases with one board operation and transfer cuts through CARRIER_BOARDING; the compiler solves the deck transfer.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds literal phase durations from approach, transfer and settle and forwards authored support destinations and rail hands, without computing foot placement.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanMovingSupport.supportTransfer: Combines lift, lead, boarded phases with one board operation and transfer cuts through CARRIER_BOARDING; the compiler solves the deck transfer. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` ("moving support supportTransfer refuses an unstaged destination deck") exercises `AutoMovieMotionHumanMovingSupport.supportTransfer` directly and asserts that moving support supportTransfer refuses an unstaged destination deck.

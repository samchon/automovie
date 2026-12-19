# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.supportTransfer

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes a two-step transfer between named carrier surfaces through CARRIER_BOARDING; the compiler solves both soles, root and deck contacts.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to crossDock, which writes phase at times as authored share fractions of duration and literal kept sole-offset targets, without solving steps.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrier.supportTransfer: Composes a two-step transfer between named carrier surfaces through CARRIER_BOARDING; the compiler solves both soles, root and deck contacts. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier supportTransfer refuses an unstaged dock surface") calls `AutoMovieMotionHumanCarrier.supportTransfer` onto surface `deck` of prop `dock`, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case transfers onto a staged surface, so the transfer itself is unmeasured.

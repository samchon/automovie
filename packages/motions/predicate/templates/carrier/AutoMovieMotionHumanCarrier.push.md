# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Wraps the authored destination point in a literal identity world frame target and passes it to pushCarrier, without deriving route or speed.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCarrier.push: Combines the level loaded walk, handle custody and reset cuts through CARRIER_WALK; the compiler plans the walk, carrier arrival and grip windows. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier push refuses an unstaged loaded carrier") calls `AutoMovieMotionHumanCarrier.push` on carrier `cart` by its `leftHandle` and `rightHandle` sites against a 10 N resistance to a point 1 m ahead, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case pushes a staged carrier, so the push itself is unmeasured.

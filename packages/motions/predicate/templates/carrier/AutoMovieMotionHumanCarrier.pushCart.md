# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.pushCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Keep the entered cart-relative offset at the stop unless the author supplies a separate floor destination.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.pushCart binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Keep the entered cart-relative offset at the stop unless the author supplies a separate floor destination. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier pushCart refuses an unstaged forward cart") calls `AutoMovieMotionHumanCarrier.pushCart` on carrier `cart` by its `leftHandle` and `rightHandle` sites against a 10 N resistance to a point 1 m ahead, its params cast past the type, in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case pushes a staged cart, so the push itself is unmeasured.

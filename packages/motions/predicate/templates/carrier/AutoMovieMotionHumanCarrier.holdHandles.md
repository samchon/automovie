# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.holdHandles

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both moving handles stay gripped for the total duration less the two authored transition intervals.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.holdHandles binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both moving handles stay gripped for the total duration less the two authored transition intervals. The public SDK test `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` ("carrier holdHandles refuses an unstaged carrier") calls `AutoMovieMotionHumanCarrier.holdHandles` on carrier `cart` for 1 second with a 0.2-second transition in the `humanTemplateFixture` context, which stages an average performer and a partner standing 0.52 m ahead but no prop, and asserts that the result is refused with a finding whose path is not empty. It does not check which parameter the refusal names. No case holds the handles of a staged carrier, so the hold itself is unmeasured.

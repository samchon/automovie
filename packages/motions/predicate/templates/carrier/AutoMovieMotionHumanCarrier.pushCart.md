# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.pushCart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walker's body keeps its authored offset from the cart as it drives the cart to the arrival frame, optionally holding the handles past the stop.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.pushCart binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Two tests in `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` exercise `AutoMovieMotionHumanCarrier.pushCart`:

- `"a retained push keeps the walker's offset and omits the release after settling"` (passing) verifies the emitted `travel` kept-offset target, `stop` end, omitted `custodyPush` release, and `stand` interrupt keeping `"grip"`.
- `"pushCart refuses the unstaged cart"` runs `pushCart` through `AutoMovieCompiler.motion.prepare` without staging `cart` and asserts a refusal naming `"cart"`; it currently fails because `motion.prepare` returns `motion.action` `kind: "service"` `value: "custodyPush"` before checking the unstaged carrier.

Playing a staged cart push is not exercised by this unit test.

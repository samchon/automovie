# src/templates/carrier/AutoMovieMotionHumanCarrier.ts#AutoMovieMotionHumanCarrier.push

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The walking route and handle load share roll and stop. Author the load, the step clock and the world arrival of the carrier independently.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanCarrier.push binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The test `"push refuses the unstaged cart"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanCarrier.test.ts` runs `AutoMovieMotionHumanCarrier.push` through `AutoMovieCompiler.motion.prepare` without staging `cart` and asserts a refusal naming `"cart"`. The test currently fails because `motion.prepare` returns `motion.action` `kind: "service"` `value: "custodyPush"` (`"This part needs an additional pose or material solution."`) before checking the unstaged carrier. Playing a staged cart push is not exercised by this unit test.

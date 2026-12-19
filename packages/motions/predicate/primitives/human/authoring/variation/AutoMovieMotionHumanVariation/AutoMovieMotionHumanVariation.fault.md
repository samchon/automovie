# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityFault declaration { type: "fault", ...props }; the Motion compiler's variation service settles the fault's weight and chance from the discipline at the performer's skill.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.fault spreads the key and discipline under the fault tag; it looks up no fault and draws nothing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.fault gives how strongly a discipline's fault shows. The public SDK test packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts ("fault declares a discipline's fault weight the compiler settles at skill, no length when it does not show, refusing an undeclared fault") compiles it as a phase length and asserts a weight range of 0.8 to 0.2 gives 0.8 s at skill 0 and 0.2 s at skill 1; a fault whose chance is 0 adds no length after a 0.5 s hold; an undeclared key is refused with a path ending in .key; and a fault with no discipline is refused.

# src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.ts#AutoMovieMotionHumanVariation.fault

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns the IAutoMovieMotionHumanQuantityFault declaration { type: "fault", ...props } naming a discipline or skill fault quantity; the Motion compiler settles the fault strength.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanVariation.fault copies its props into the literal fault quantity declaration and calls no helper or calculation.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanVariation.fault declares a discipline or skill fault quantity and settles its strength. The public SDK test 'declares a fault quantity settled by the discipline and refuses an undeclared fault' in packages/motions/src/primitives/human/authoring/variation/AutoMovieMotionHumanVariation.test.ts verifies the discipline-settled declaration, reported use and refusal of an undeclared fault.

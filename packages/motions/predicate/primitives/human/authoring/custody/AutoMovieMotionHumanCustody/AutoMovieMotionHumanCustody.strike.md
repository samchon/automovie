# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.strike

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a struck prop sent away by a surface or held tool toward a target, velocity or deflection; the Motion compiler solves the impact and resulting flight.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `custodyStrike` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.strike: Motion primitive. It declares a struck prop sent away by a surface or held tool toward a target, velocity or deflection; the Motion compiler solves the impact and resulting flight. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody strike keeps the struck prop and impact metadata") exercises `AutoMovieMotionHumanCustody.strike` directly and asserts that custody strike keeps the struck prop and impact metadata.

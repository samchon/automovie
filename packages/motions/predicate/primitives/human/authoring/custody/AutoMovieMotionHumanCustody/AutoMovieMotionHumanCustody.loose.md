# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop loosed from a launcher along a line at a speed, with optional opening hand; the Motion compiler releases it and computes the flight along that line.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyLoose` operation built from the loosed prop, line, speed and hand data.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.loose: Motion primitive. It declares a prop loosed from a launcher along a line at a speed, with optional opening hand; the Motion compiler releases it and computes the flight along that line. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody loose keeps the loosed prop and line speed") exercises `AutoMovieMotionHumanCustody.loose` directly and asserts that custody loose keeps the loosed prop and line speed.

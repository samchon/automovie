# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.loose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a prop loosed from a launcher along a line at a speed, with optional opening hand; the Motion compiler releases it and computes the flight along that line.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyLoose` operation built from the loosed prop, line, speed and hand data.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("loose sends the prop along its own line at the stated speed ...") compiles an arrow loosed along its own nock-to-tip line. It checks one launch at the stated instant along that line at the stated speed, a doubled speed for a doubled input, a launch turned with the arrow when the arrow is turned, the same launch for the same input, and the refusals of an undeclared point and of a launcher's mouth.

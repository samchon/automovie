# src/primitives/entity/prop/AutoMovieMotionProp.ts#AutoMovieMotionProp.fractureSeparate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a rigid movement declaring a prop breaking and its pieces flying at authored horizontal rates over a level floor; the compiler simulates the pieces.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Attaches the velocities list literally to the broken record and builds the level support plane from the authored floor and friction fields.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionProp.fractureSeparate: Returns a rigid movement declaring a prop breaking and its pieces flying at authored horizontal rates over a level floor; the compiler simulates the pieces. The public SDK test `packages/motions/src/primitives/entity/prop/AutoMovieMotionProp.test.ts` ("fractureSeparate sends every piece at its authored horizontal velocity") exercises `AutoMovieMotionProp.fractureSeparate` directly and asserts that fractureSeparate sends every piece at its authored horizontal velocity.

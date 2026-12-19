# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a carried body cradled in one arm's crook with optional sway; the Motion compiler solves the cradle pose and the carried body's motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCradle` operation holding its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanCustody.cradle: Motion primitive. It declares a carried body cradled in one arm's crook with optional sway; the Motion compiler solves the cradle pose and the carried body's motion. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("custody cradle keeps the carried body and supporting arm") exercises `AutoMovieMotionHumanCustody.cradle` directly and asserts that custody cradle keeps the carried body and supporting arm.

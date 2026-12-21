# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a carried body cradled in one arm's crook with optional sway; the Motion compiler solves the cradle pose and the carried body's motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCradle` operation holding its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"give, receive, juggle, cradle, push, share and strike declare their custody operations"` in `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` calls `AutoMovieMotionHumanCustody.cradle` and admits it through `AutoMovieCompiler.motion.program`. Played cradling is not exercised by this unit test.

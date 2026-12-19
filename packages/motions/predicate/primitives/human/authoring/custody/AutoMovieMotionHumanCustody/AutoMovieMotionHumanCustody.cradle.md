# src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.ts#AutoMovieMotionHumanCustody.cradle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a carried body cradled in one arm's crook with optional sway; the Motion compiler solves the cradle pose and the carried body's motion.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and returns the literal `custodyCradle` operation holding its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanCustody.test.ts` ("cradle lays the held body in the crook ...") compiles a cradle of an infant model held in the left arm, for the `m-average` and `f-small` bodies. It checks that the left hand keeps its grip and the right hand bears the body from the cradle instant, that a `held` event is published there, that the arm stays still without a sway, that a sway swings the elbow across its line by more for a wider amplitude and brings it back after a whole period, and the refusal of a body without a `nape` site.

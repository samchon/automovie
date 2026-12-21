# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `gripOn` operation containing the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("on declares a handle grip and admits through the compiler") verifies declaration structure and `compiler.motion.program(...)` admission for `AutoMovieMotionHumanGrip.on`, and passes on HEAD. Full playback and refusal verification of handle grip closure, custody opening and release remains pending.

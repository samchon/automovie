# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `gripOn` operation containing the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGrip.on: Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("grip on keeps the target site, hand and closing instant") exercises `AutoMovieMotionHumanGrip.on` directly and asserts that grip on keeps the target site, hand and closing instant.

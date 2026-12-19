# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.on

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It calls no helper and only returns the literal `gripOn` operation containing the supplied props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanGrip.on` keeps its promise: Motion primitive. It declares a hand reaching a site, closing, moving a gripped prop through stages and opening, with optional placement and custody; the Motion compiler solves the reach, digits, prop path and release. The SDK cases in `packages/motions/src/executable/cases/feature/apparatusFeatures.ts` (apparatus-ring-hang, apparatus-dead-hang) and `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-nock, archery-draw, archery-loose) and `packages/motions/src/executable/cases/feature/conditioningFeatures.ts` (conditioning-a-skip-*) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.

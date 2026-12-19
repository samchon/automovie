# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `gripDrive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionHumanGrip.drive` keeps its promise: Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-nock, archery-draw, archery-loose) and `packages/motions/src/executable/cases/feature/crossbowFeatures.ts` (crossbow-aim, crossbow-shoot) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.

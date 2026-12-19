# src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.ts#AutoMovieMotionHumanGrip.drive

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

It uses no helper and returns the literal `gripDrive` operation from its props.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGrip.drive: Motion primitive. It declares a hand pressing, turning, sliding or swinging a mechanism site with `drive` and `driven` events; the Motion compiler solves the hand contact and linked joint travel. The public SDK test `packages/motions/src/primitives/human/authoring/custody/AutoMovieMotionHumanGrip.test.ts` ("grip driveTool keeps the tool angle, clearance and the mating sites") exercises `AutoMovieMotionHumanGrip.drive` directly and asserts that grip driveTool keeps the tool angle, clearance and the mating sites.

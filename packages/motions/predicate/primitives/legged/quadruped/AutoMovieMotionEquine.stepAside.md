# src/primitives/legged/quadruped/AutoMovieMotionEquine.ts#AutoMovieMotionEquine.stepAside

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns a one-step lateral steps program ordering near fore, near hind, far fore and far hind; the compiler executes the side steps.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal step sequence from the authored side and width with limb names, comparing no hoof positions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionEquine.stepAside: Returns a one-step lateral steps program ordering near fore, near hind, far fore and far hind; the compiler executes the side steps. The public SDK test `packages/motions/src/primitives/legged/quadruped/AutoMovieMotionEquine.test.ts` ("equine act %s compiles over its authored phases", row `stepAside`) exercises `AutoMovieMotionEquine.stepAside` directly and asserts that equine act stepAside compiles over its authored phases.

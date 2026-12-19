# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement combining a supplied course with wing-beat travel data; the compiler animates wings along that course.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Attaches the authored wings to a literal widings travel record and forwards the entity and course unchanged, without wing kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionBird.bindWings: Returns an entity movement combining a supplied course with wing-beat travel data; the compiler animates wings along that course. The public SDK test `packages/motions/src/primitives/entity/animal/AutoMovieMotionBird.test.ts` ("bindWings plays the authored wingbeat over a supplied course") exercises `AutoMovieMotionBird.bindWings` directly and asserts that bindWings plays the authored wingbeat over a supplied course.

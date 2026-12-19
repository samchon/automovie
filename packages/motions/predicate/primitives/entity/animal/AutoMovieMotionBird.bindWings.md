# src/primitives/entity/animal/AutoMovieMotionBird.ts#AutoMovieMotionBird.bindWings

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement combining a supplied course with wing-beat travel data; the compiler animates wings along that course.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Attaches the authored wings to a literal widings travel record and forwards the entity and course unchanged, without wing kinematics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The source function `AutoMovieMotionBird.bindWings` keeps its promise: Returns an entity movement combining a supplied course with wing-beat travel data; the compiler animates wings along that course. No valid SDK test in the checkout currently exercises this function's own promise; it remains a reported test blocker.

# src/primitives/human/authoring/navigation/AutoMovieMotionHumanNavigation.ts#AutoMovieMotionHumanNavigation.walkPath

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

A floor and a place on it are paired for a walk, the place as world metres or as a frame of the scene. The way round what stands there is the compiler's to find.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

A bare point becomes a world frame without a turn.

- satisfied: true

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The test asks each of two bodies to come round the solid to the place, and a place inside the solid to be refused. The compiler has no planner for such a floor yet, so the detour is refused today; the `@todo` at the function names it.

- satisfied: false

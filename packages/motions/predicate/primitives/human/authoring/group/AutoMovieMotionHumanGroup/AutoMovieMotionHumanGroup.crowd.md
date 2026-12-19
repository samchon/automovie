# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns formation members from src/internal/group/groupCrowd.ts#groupCrowd declaring avoiding goals, obstacles, panic and groups for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.crowd delegates to groupCrowd, which assembles member walkers, pace, goals and obstacle declarations through declareGroupFrames/declareGroupWalker/declareGroupPace; avoidance remains a compiler task.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.crowd declares: Returns formation members from src/internal/group/groupCrowd.ts#groupCrowd declaring avoiding goals, obstacles, panic and groups for the Motion compiler. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

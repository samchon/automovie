# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.crowd

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns formation members from src/internal/group/groupCrowd.ts#groupCrowd declaring avoiding goals, obstacles, panic and groups for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.crowd delegates to groupCrowd, which assembles member walkers, pace, goals and obstacle declarations through declareGroupFrames/declareGroupWalker/declareGroupPace; avoidance remains a compiler task.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.crowd declares each crowd member's frame with goals, gait, window, latency, obstacles, panic and together groups. The public SDK test 'declares each crowd member's goals, gait, window, latency, obstacles, panic and together groups' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies avoiding spacing, shared group identity, member goals and defaults for absent options.

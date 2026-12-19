# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.queue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns advance frames from src/internal/group/groupQueue.ts#groupQueue declaring the queue exit, start and delay for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.queue calls groupQueue, which builds the advancing declaration and walker pace through declareGroupFrames, declareGroupWalker and declareGroupPace without computing follower paths.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.queue declares each member's queue frame with exit, start, delay and walker order. The public SDK test 'declares the queue's exit, start, delay and walker order for every member' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies member order, group spacing, shared exit and start, delay, gait, seed and deterministic repeats.

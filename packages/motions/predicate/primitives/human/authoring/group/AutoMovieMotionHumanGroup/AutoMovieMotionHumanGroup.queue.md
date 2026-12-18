# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.queue

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns advance frames from src/internal/group/groupQueue.ts#groupQueue declaring the queue exit, start and delay for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.queue calls groupQueue, which builds the advancing declaration and walker pace through declareGroupFrames, declareGroupWalker and declareGroupPace without computing follower paths.

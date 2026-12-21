# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.beats

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Mark the first beat in every bar and preserve phase even at negative start times.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanCue.beats` returns `{ type: "beats", beats }` directly without computing beat periods, downbeat indices or film seconds locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` prepare beat tracks through `motionSession().motion.prepare`, verifying meter-1 downbeats, lone beats, fractional-tempo phase from negative start `-1`, and refusal of oversized counts at `count`.

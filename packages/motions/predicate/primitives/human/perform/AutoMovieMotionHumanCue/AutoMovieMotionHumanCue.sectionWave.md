# src/primitives/human/perform/AutoMovieMotionHumanCue.ts#AutoMovieMotionHumanCue.sectionWave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Place a wave by time or along a measured path. Preserve the valid prefix when a section reverses.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Function `AutoMovieMotionHumanCue.sectionWave` returns `{ type: "sectionWave", wave }` without dividing distances by wave speed or validating monotonic section order locally.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Tests in `packages/motions/src/primitives/human/perform/AutoMovieMotionHumanCue.test.ts` prepare `AutoMovieMotionHumanCue.sectionWave` through the public motion session, checking both distance/speed and explicit-second forms, partial-prefix preservation on reversed distances (`distances[2]`), and refusals of zero speed and empty times.

# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.wave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns one passing cue declaration per member from src/internal/group/groupWave.ts#groupWave using the authored direction, start, cited 12 m/s speed and 9 m width; the compiler places the cues.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.wave delegates to groupWave, which maps each member to a passing declaration carrying the cited Farkas et al. speed and width; no arrival time is computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.wave places each seated member's wave rise, peak and down times from the front, direction, start, speed and width. The public SDK test 'places each member's wave rise, peak and down time from the front, direction, start, speed and width' in packages/motions/src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.test.ts verifies member cue tracks and arrival order; the group performance tests resolve their rise instants through the public performance.

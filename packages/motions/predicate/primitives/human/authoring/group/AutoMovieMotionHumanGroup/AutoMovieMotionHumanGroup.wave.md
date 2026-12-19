# src/primitives/human/authoring/group/AutoMovieMotionHumanGroup.ts#AutoMovieMotionHumanGroup.wave

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. Returns one passing cue declaration per member from src/internal/group/groupWave.ts#groupWave using the authored direction, start, cited 12 m/s speed and 9 m width; the compiler places the cues.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanGroup.wave delegates to groupWave, which maps each member to a passing declaration carrying the cited Farkas et al. speed and width; no arrival time is computed in the primitive.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanGroup.wave declares: Returns one passing cue declaration per member from src/internal/group/groupWave.ts#groupWave using the authored direction, start, cited 12 m/s speed and 9 m width; the compiler places the cues. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.site

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named prop point or staged offset frame reader from this.playback.site(subject, point).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.site delegates to the compiled playback's site reader and evaluates no articulation frame.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.site returns a reader for a named prop point's world frame at film seconds. The public SDK test 'returns a placed prop's rest frame, attachments, articulated state and named sites' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies a marker tip at its translated world point and refusal of a missing point with the point axis and a null frame.

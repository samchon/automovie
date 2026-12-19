# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.posture

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the active pre-layer posture reader for the named person from this.playback.posture(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.posture delegates to the compiled playback's posture reader and computes no joint values.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.posture declares reading a performer's displayed posture at a film second. The public SDK test in packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts reads postures through it, and prepareMotionFeaturePoint.ts uses the same posture reader for feature-case measurements.

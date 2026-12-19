# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.state

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the articulated-degree travel reader for a prop from this.playback.state(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.state forwards to the compiled playback's stored travel reader and computes no articulation value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.state returns a reader of a prop's articulation travel in each articulation's own unit from film seconds. The public SDK test 'returns a placed prop's rest frame, attachments, articulated state and named sites' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies a dial track reads zero at the start, 22.5 degrees at half a second and holds 45 degrees after its duration.

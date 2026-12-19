# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.state

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the articulated-degree travel reader for a prop from this.playback.state(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.state forwards to the compiled playback's stored travel reader and computes no articulation value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.state declares: Motion playback reader. Returns the articulated-degree travel reader for a prop from this.playback.state(subject). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

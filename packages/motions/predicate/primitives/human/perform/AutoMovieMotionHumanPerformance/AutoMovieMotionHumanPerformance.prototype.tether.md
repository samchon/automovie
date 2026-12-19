# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.tether

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the tethers of a prop as stored line readers from this.playback.tether(subject, id).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.tether delegates to the compiled playback's tether reader and computes no catenary or slack geometry.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.tether declares: Motion playback reader. Returns the tethers of a prop as stored line readers from this.playback.tether(subject, id). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

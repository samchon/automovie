# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.softRim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named opening rim's particle reader from this.playback.softRim(subject, name).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.softRim returns the compiled playback's rim reader and performs no material lookup or position sampling itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.softRim declares: Motion playback reader. Returns the named opening rim's particle reader from this.playback.softRim(subject, name). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

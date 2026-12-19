# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.flights

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prop's recorded flights from this.playback.flights(subject), the compiler-prepared launch and impact record.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.flights only forwards the subject lookup to the compiled playback's stored flight list and computes no ballistics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.flights declares: Motion playback reader. Returns the prop's recorded flights from this.playback.flights(subject), the compiler-prepared launch and impact record. No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

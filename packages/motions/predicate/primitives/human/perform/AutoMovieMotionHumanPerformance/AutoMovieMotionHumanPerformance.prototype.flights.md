# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.flights

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the prop's recorded flights from this.playback.flights(subject), the compiler-prepared launch and impact record.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.flights only forwards the subject lookup to the compiled playback's stored flight list and computes no ballistics.

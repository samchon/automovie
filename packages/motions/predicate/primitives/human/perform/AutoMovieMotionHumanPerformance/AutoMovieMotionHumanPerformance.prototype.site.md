# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.site

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named prop point or staged offset frame reader from this.playback.site(subject, point).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.site delegates to the compiled playback's site reader and evaluates no articulation frame.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.site declares: Motion playback reader. Returns the named prop point or staged offset frame reader from this.playback.site(subject, point). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

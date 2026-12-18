# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.frame

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns bound display demand readings from this.playback.frame(demand) for the people and props requested at instants.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.frame calls the compiled playback's frame binder and returns its reader or findings; it evaluates no display projection itself.

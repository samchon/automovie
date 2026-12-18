# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Bakes a simulation window through await this.playback.simulate(window, mode) and returns a new AutoMovieMotionHumanPerformance carrying the same input and the baked playback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.simulate delegates the physical solve and asynchronous bake to the compiled playback; this method only awaits that result and re-wraps the returned playback without computing physics.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Bakes a simulation window through await this.playback.simulate(window, mode) and returns a new AutoMovieMotionHumanPerformance carrying the same input and the baked playback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.simulate delegates the physical solve and asynchronous bake to the compiled playback; this method only awaits that result and re-wraps the returned playback without computing physics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.simulate declares: Motion playback reader. Bakes a simulation window through await this.playback.simulate(window, mode) and returns a new AutoMovieMotionHumanPerformance carrying the same input and the baked playback. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

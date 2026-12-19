# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulate

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Bakes a simulation window through await this.playback.simulate(window, mode) and returns a new AutoMovieMotionHumanPerformance carrying the same input and the baked playback.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.simulate delegates the physical solve and asynchronous bake to the compiled playback; this method only awaits that result and re-wraps the returned playback without computing physics.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.simulate bakes a simulation window through the physical solver and returns a performance carrying the baked playback. The public SDK test 'bakes a kinematic simulation window and reports it from simulations' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies a kinematic window succeeds with its recorded duration, repeats the same cache identity and refuses a window outside the film at the window axis.

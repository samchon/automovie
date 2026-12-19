# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulations

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the windows baked into the film in bake order from this.playback.simulations().

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.simulations forwards to the compiled playback's stored simulation list and computes no simulation state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.simulations returns the windows baked into the performance in bake order. The public SDK test 'bakes a kinematic simulation window and reports it from simulations' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the baked performance reports the asked window and mode, the original performance reports no baked windows and a refused bake reports none.

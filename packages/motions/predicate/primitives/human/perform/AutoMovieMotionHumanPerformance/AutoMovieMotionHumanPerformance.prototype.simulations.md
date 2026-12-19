# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.simulations

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the windows baked into the film in bake order from this.playback.simulations().

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.simulations forwards to the compiled playback's stored simulation list and computes no simulation state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.simulations declares: Motion playback reader. Returns the windows baked into the film in bake order from this.playback.simulations(). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.soft

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named soft prop's particle-position reader result from this.playback.soft(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.soft forwards to the compiled playback's soft-body reader, which was prepared and baked by the Motion compiler; no cloth or particle solve occurs here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.soft declares: Motion playback reader. Returns the named soft prop's particle-position reader result from this.playback.soft(subject). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.soft

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named soft prop's particle-position reader result from this.playback.soft(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.soft forwards to the compiled playback's soft-body reader, which was prepared and baked by the Motion compiler; no cloth or particle solve occurs here.

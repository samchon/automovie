# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.bones

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the compiled playback's world-bone reader for the named person by delegating to this.playback.bones(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.bones forwards the subject to the compiled playback reader; all bone placement was prepared by the Motion compiler and no bone transform is computed here.

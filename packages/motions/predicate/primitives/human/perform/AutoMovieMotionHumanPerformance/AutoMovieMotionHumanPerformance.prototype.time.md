# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.time

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Resolves a film second for a scheduled instant through this.playback.time(at), returning its value or finding.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.time calls the compiled playback's instant resolver and performs no event or cue selection itself.

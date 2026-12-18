# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareAim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares a target aim reader through this.playback.prepareAim(target, own) for the aiming person's body and bones at film seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.prepareAim returns the compiled playback's aim reader; it evaluates no target point, normal or posture relation itself.

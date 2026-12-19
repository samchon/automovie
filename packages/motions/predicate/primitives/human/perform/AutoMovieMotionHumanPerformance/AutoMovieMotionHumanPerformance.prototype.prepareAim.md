# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareAim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Prepares a target aim reader through this.playback.prepareAim(target, own) for the aiming person's body and bones at film seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.prepareAim returns the compiled playback's aim reader; it evaluates no target point, normal or posture relation itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.prepareAim prepares a target and aiming-person reader resolving world points and normals at film seconds. The public SDK test 'returns the rhythm bearing of held custody and prepares target aims' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies a world point with normalized normal, a self sternum target on the performer's bones and refusal of an unknown region with a null frame.

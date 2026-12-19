# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.bones

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the compiled playback's world-bone reader for the named person by delegating to this.playback.bones(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.bones forwards the subject to the compiled playback reader; all bone placement was prepared by the Motion compiler and no bone transform is computed here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.bones returns the compiled playback's world-bone reader for a named person at film seconds. The public SDK test 'reads a performer's pose, bones, posture, segments and overlays from the placed film' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the cached reader, a resolved left-foot bone with finite world height and repeated deep equality; the reaction test also reads foot and seat witnesses through it.

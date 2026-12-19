# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.pose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named person's displayed pose reader from this.playback.pose(subject) at film seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.pose returns the compiled playback's pose reader; all sampling and solving were prepared by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.pose returns a performer's displayed canonical pose reader at film seconds. The public SDK test 'reads a performer's pose, bones, posture, segments and overlays from the placed film' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the cached reader, skeleton identity, non-null root and repeated deep equality at a film second.

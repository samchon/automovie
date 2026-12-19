# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.pose

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named person's displayed pose reader from this.playback.pose(subject) at film seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.pose returns the compiled playback's pose reader; all sampling and solving were prepared by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.pose declares reading a performer's displayed whole-body pose at a film second. The public SDK test in test/src/fixtures/e2e-template-sdk/test_sdk_motion_run.ts and the feature harness checkMotionFeatureCase.test.ts read displayed poses through it and check the shared joint-range, clearance and continuity verdicts.

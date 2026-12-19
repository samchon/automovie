# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.segments

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named person's placed action segments in order from this.playback.segments(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.segments delegates to the compiled playback's schedule segments and computes no placement or timing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.segments declares reading the placed action segments of a performer in film order. The public SDK scenarios in test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts and test_sdk_motion_run.ts read segments through it, and packages/motions/src/executable/cases/feature/readMotionFeatureInstant.ts reads the same segment events for feature-case promises.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.time

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Resolves a film second for a scheduled instant through this.playback.time(at), returning its value or finding.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.time calls the compiled playback's instant resolver and performs no event or cue selection itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.time declares reading a named event or cue instant of an action. The public SDK scenarios in test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts and test_sdk_motion_run.ts and the test in packages/motions/src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.test.ts read event instants through it while checking their order.

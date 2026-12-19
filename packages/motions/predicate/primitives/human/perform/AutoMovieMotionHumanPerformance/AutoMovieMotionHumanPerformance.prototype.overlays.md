# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.overlays

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the placed overlay records for a person from this.playback.overlays(subject) in placement order.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.overlays only reads the compiled playback's overlay records for the subject and performs no channel assignment or blending.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.overlays declares reading the overlays that play over a performer's actions. The public SDK scenario in test/src/fixtures/e2e-template-sdk/test_sdk_motion_compose.ts checks that a plays a single gesture overlay and reads it through take.overlays("a"); packages/motions/src/executable/cases/feature/readMotionFeatureInstant.ts also reads overlays for feature-case instants.

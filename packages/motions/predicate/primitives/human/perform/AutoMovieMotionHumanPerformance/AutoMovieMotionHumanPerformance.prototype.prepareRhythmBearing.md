# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareRhythmBearing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the rhythm bearing reader of upper-body support and prop custody for the named person from this.playback.prepareRhythmBearing(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.prepareRhythmBearing delegates to the compiled playback's prepared reader and computes no support or grip value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.prepareRhythmBearing returns the upper-body support and prop-custody reader for a named person. The public SDK test 'returns the rhythm bearing of held custody and prepares target aims' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies both hands report custody for left and right held props, the trunk reports no seat or chest support, and repeat reads agree.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prepareRhythmBearing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the rhythm bearing reader of upper-body support and prop custody for the named person from this.playback.prepareRhythmBearing(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.prepareRhythmBearing delegates to the compiled playback's prepared reader and computes no support or grip value.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.prepareRhythmBearing declares: Motion playback reader. Returns the rhythm bearing reader of upper-body support and prop custody for the named person from this.playback.prepareRhythmBearing(subject). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

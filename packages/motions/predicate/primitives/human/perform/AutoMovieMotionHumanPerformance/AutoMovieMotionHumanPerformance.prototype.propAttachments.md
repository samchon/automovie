# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.propAttachments

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the settled bone-attachment spans for a prop from this.playback.propAttachments(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.propAttachments reads the compiled playback's stored attachment spans and computes no attachment keys.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.propAttachments declares: Motion playback reader. Returns the settled bone-attachment spans for a prop from this.playback.propAttachments(subject). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

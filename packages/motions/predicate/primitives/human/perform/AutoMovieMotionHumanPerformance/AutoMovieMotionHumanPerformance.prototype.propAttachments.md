# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.propAttachments

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the settled bone-attachment spans for a prop from this.playback.propAttachments(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.propAttachments reads the compiled playback's stored attachment spans and computes no attachment keys.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.propAttachments returns a prop's non-overlapping settled bone-attachment spans in film order. The public SDK test 'returns a placed prop's rest frame, attachments, articulated state and named sites' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the held ball's spans are nonempty, ordered by time end and include the performer's right-hand bone.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.softLoad

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the reader of force a soft prop exerts on a gripping hand from this.playback.softLoad(subject, person, side).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.softLoad delegates to the compiled playback's soft-load reader and computes no contact force.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.softLoad declares: Motion playback reader. Returns the reader of force a soft prop exerts on a gripping hand from this.playback.softLoad(subject, person, side). No valid public SDK feature-promise test currently exercises this function, so its promise and shared-law checks remain open.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.hits

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the recorded interaction hits, optionally filtered by subject, from this.playback.hits(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.hits delegates to the compiled playback's stored hit list and computes no collision or contact result.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.hits returns the shared interaction hit record in time order, optionally filtered by struck subject. The public SDK test 'reads a launched prop's flight, ball play, hit record and fracture plan' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the ball hit on the wall, its target and object ids, and that the subject-filtered result equals the filtered full hit list.

# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named prop's world-frame reader from this.playback.prop(subject) at film seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.prop returns the compiled playback's prop-frame reader; grip carry and flight frames were resolved by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.prop returns a placed prop's world frame reader at film seconds. The public SDK tests 'returns a placed prop's rest frame, attachments, articulated state and named sites' and 'reads a launched prop's flight, ball play, hit record and fracture plan' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verify a marker's rest frame, a held ball's finite frame and the flying ball matching its flight frame.

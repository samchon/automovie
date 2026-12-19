# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.prop

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named prop's world-frame reader from this.playback.prop(subject) at film seconds.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.prop returns the compiled playback's prop-frame reader; grip carry and flight frames were resolved by the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test


AutoMovieMotionHumanPerformance.prototype.prop declares reading a placed prop's displayed frame at a film second. The public SDK feature cases for apparatus, floor, handling and street props in packages/motions/src/executable/cases/feature/ read their prop frames through performance.prop() while the harness checks contact and clearance verdicts.

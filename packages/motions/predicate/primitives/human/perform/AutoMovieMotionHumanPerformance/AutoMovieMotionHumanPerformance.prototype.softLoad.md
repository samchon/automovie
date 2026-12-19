# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.softLoad

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the reader of force a soft prop exerts on a gripping hand from this.playback.softLoad(subject, person, side).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.softLoad delegates to the compiled playback's soft-load reader and computes no contact force.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.softLoad returns the world-frame force on a gripping hand from a solved soft prop. The public SDK test 'solves soft particle positions, named rims and gripping hand loads' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the right hand reports a finite nonzero vertical bearing force from the anchored cloth and the unengaged left hand reports the zero vector.

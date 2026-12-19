# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.soft

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named soft prop's particle-position reader result from this.playback.soft(subject).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.soft forwards to the compiled playback's soft-body reader, which was prepared and baked by the Motion compiler; no cloth or particle solve occurs here.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.soft returns a soft prop's solved particle-position reader by film seconds. The public SDK test 'solves soft particle positions, named rims and gripping hand loads' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies a hand-anchored indexed cloth returns twelve finite world coordinates at rest and later seconds and that the state changes over time.

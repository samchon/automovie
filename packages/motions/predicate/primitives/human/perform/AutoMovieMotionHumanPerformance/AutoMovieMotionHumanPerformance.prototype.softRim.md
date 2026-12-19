# src/primitives/human/perform/AutoMovieMotionHumanPerformance.ts#AutoMovieMotionHumanPerformance.prototype.softRim

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion playback reader. Returns the named opening rim's particle reader from this.playback.softRim(subject, name).

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

AutoMovieMotionHumanPerformance.prototype.softRim returns the compiled playback's rim reader and performs no material lookup or position sampling itself.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanPerformance.prototype.softRim samples a named material rim's world positions in cyclic particle order. The public SDK test 'solves soft particle positions, named rims and gripping hand loads' in packages/motions/src/primitives/human/perform/AutoMovieMotionHumanPerformance.test.ts verifies the hem rim returns its four vertices matching the soft particle positions and that an unknown rim is refused at the rim axis with a null frame.

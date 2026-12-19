# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareSwing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a swing there and back on a clock of two half periods by declaring the swing operation from start to end and there and back phases measured by measureSwing for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only builds the swing operation through the local swing constructor and references it twice in literal fixed phase lengths via measureSwing; no period, amplitude trajectory or pose is calculated here, and the compiler computes the swing.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.prepareSwing declares: It returns a swing there and back on a clock of two half periods by declaring the swing operation from start to end and there and back phases measured by measureSwing for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("prepareSwing returns a there-and-back clock around the entered turning point") verifies AutoMovieMotionHumanBase.prepareSwing through AutoMovieMotionCompiler.human: from a hanging entry at the turning angle the returned clock compiles one full period publishing bottom1 and bottom2, repeats deterministically with continuous in-range posture, and an entry away from the requested amplitude is refused on the amplitude axis.

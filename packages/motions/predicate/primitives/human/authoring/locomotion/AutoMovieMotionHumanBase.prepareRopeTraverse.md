# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.prepareRopeTraverse

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It returns a timed rope or bar traverse on a clock as long as the crossing, declaring a climb over the rope line with handed travel and style and a traversing phase referencing it for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body only maps the authored rope route, line site, along travel, style and manner into a literal climb operation and operation-length clock phase; it solves no hand-over-hand path or traversal time, and the compiler computes both.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.prepareRopeTraverse`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

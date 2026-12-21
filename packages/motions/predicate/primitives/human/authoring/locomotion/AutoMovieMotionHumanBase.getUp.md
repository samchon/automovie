# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.getUp

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares rising from the floor to standing through ordered stances as a support operation with stage-indexed contacts, posture keys and an ending standing state for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Each named stage declares a set of bearing parts and an authored posture. The compiler joins successive contacts and resolves their positions.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.getUp`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

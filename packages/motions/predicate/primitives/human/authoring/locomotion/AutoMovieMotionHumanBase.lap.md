# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sitting down onto a seated partner's lap as a support part built by sitDown with a named place seat frame on the partner entity, delegated to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The pelvis targets the named partner’s lap. The compiler locates that place on the moving partner.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"seating, kneeling, rising, support and floor-transition builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` calls `AutoMovieMotionHumanBase.lap`, checks the emitted declaration, and admits it through `AutoMovieCompiler.motion.program`.

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sitting down onto a seated partner's lap as a support part built by sitDown with a named place seat frame on the partner entity, delegated to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function forwards the shared times and a literal lap place target to the local sitDown declaration builder; it computes no lap height, seat contact or pose and the compiler resolves the lap support.

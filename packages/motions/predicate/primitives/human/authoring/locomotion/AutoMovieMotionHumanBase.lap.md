# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sitting down onto a seated partner's lap as a support part built by sitDown with a named place seat frame on the partner entity, delegated to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function forwards the shared times and a literal lap place target to the local sitDown declaration builder; it computes no lap height, seat contact or pose and the compiler resolves the lap support.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.lap declares: It declares sitting down onto a seated partner's lap as a support part built by sitDown with a named place seat frame on the partner entity, delegated to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("lap sits down onto a seated partner's lap and ends seated") verifies AutoMovieMotionHumanBase.lap through AutoMovieMotionCompiler.human with a staged partner: the placed lap seat target compiles through sitDown to a seated end with deterministic continuous in-range motion.

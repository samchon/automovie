# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.lap

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sitting down onto a seated partner's lap as a support part built by sitDown with a named place seat frame on the partner entity, delegated to the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The pelvis targets the named partner’s lap. The compiler locates that place on the moving partner.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

Prior coverage before the SDK migration follows. The current implementation is unverified.

AutoMovieMotionHumanBase.lap declares: It declares sitting down onto a seated partner's lap as a support part built by sitDown with a named place seat frame on the partner entity, delegated to the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("lap sits down onto a seated partner's lap and ends seated") verifies AutoMovieMotionHumanBase.lap through AutoMovieMotionCompiler.human with a staged partner: the placed lap seat target compiles through sitDown to a seated end with deterministic continuous in-range motion.

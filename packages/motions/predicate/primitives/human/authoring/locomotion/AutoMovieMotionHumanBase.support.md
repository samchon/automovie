# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.support

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares body weight borne on any parts over authored windows, returning either a stanceSupport operation when stances are given or a support operation with contacts and keys, for the Motion compiler to solve.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The implementation only chooses the stanceSupport or support literal by testing for the stances field and returns the supplied props; it calls no helper and performs no clearance or support solve.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.support declares: It declares body weight borne on any parts over authored windows, returning either a stanceSupport operation when stances are given or a support operation with contacts and keys, for the Motion compiler to solve. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("support carries a keyed support sequence and a stances sequence, refusing empty contacts") verifies AutoMovieMotionHumanBase.support through AutoMovieMotionCompiler.human: both the keyed contact form and the stance form compile to a standing end with their contacts and deterministic continuous in-range posture, while an empty contact list is refused on the contacts axis.

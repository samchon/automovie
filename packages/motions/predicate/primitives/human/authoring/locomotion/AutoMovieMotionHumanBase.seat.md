# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.seat

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a base that stays seated as entered, returning an entered part with a seated base requirement so the Motion compiler keeps the seat and planted feet.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function builds the literal seated requirement through the local entered declaration builder and performs no helper calculation or body query; the compiler resolves the held seat.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.seat declares: It declares a base that stays seated as entered, returning an entered part with a seated base requirement so the Motion compiler keeps the seat and planted feet. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("seat holds a seated entry without requiring its support to rest") verifies AutoMovieMotionHumanBase.seat through AutoMovieMotionCompiler.human: a seated entry with a moving seat support holds its root with deterministic continuous in-range posture, while a standing entry is refused on the base axis.

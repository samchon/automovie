# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.base

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that the action start from one of the listed base kinds as an entry requirement record for support in AutoMovieMotionHumanBase.entered, which the Motion compiler checks against the entered body.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal base requirement object holding the supplied kinds array and calls no helper or body query.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.base declares: It declares an entry requirement that the action start from one of the listed base kinds as an entry requirement record for support in AutoMovieMotionHumanBase.entered, which the Motion compiler checks against the entered body. The public SDK test packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts ("base admits a listed standing entry and refuses another base with its value") verifies AutoMovieMotionHumanEntry.base through AutoMovieMotionCompiler.human: an entered base requiring standing or seated admits the standing entry, while requiring seated refuses standing on the base axis with the entered value.

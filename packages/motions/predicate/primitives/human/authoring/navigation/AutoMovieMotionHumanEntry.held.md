# src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.ts#AutoMovieMotionHumanEntry.held

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares an entry requirement that a named prop is held in a hand as an entry requirement record carrying the authored prop and optional side for AutoMovieMotionHumanBase.entered, which the Motion compiler checks.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function wraps the supplied held props in a one-element array and returns the literal requirement object without calling helpers or reading custody state.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanEntry.held declares: It declares an entry requirement that a named prop is held in a hand as an entry requirement record carrying the authored prop and optional side for AutoMovieMotionHumanBase.entered, which the Motion compiler checks. The public SDK test packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanEntry.test.ts ("held accepts the named prop in the selected hand and refuses an absent or wrong hand") verifies AutoMovieMotionHumanEntry.held through AutoMovieMotionCompiler.human: a cup held in the left hand admits either-hand and left-side requirements, while the right-side requirement and an empty entry are refused on the require.held[0].prop affordance axis with value cup.

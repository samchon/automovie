# src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.ts#AutoMovieMotionHumanBearing.bear

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares a body part bearing weight on a named surface over a window as a bearingBear operation carrying the authored part, surface, replaced supports and load for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body wraps the supplied props in the literal bearingBear record and performs no helper call or contact calculation; the compiler resolves the bearing point and support transition.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBearing.bear declares: It declares a body part bearing weight on a named surface over a window as a bearingBear operation carrying the authored part, surface, replaced supports and load for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.test.ts ("bear puts a hand on a surface with its authored shape and load options") verifies AutoMovieMotionHumanBearing.bear through AutoMovieMotionCompiler.human: the compiled right-hand bearing begins its contact after the reach with the authored flat shape, while a non-hand shape setting is refused on the shape axis and a far target is refused with its reach reason.

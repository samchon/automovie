# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.nestle

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares sliding a lying body to a partner's region and following it from contact as a nestle operation with the authored partner, regions, gap and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The body returns the literal nestle declaration from props unchanged and calls no helper or surface fit; the compiler resolves the slide and attachment.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.nestle declares: It declares sliding a lying body to a partner's region and following it from contact as a nestle operation with the authored partner, regions, gap and window for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("nestle slides a lying body to its partner's region") exercises AutoMovieMotionHumanBase.nestle through AutoMovieMotionCompiler.human with a staged partner and the authored regions and window, expecting a compiled slide of the declared duration; the compiler currently refuses the operand because it has no service for nestle yet.

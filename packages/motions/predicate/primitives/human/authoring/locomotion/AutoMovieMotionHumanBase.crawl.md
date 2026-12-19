# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares crawling on hands with knees or feet while chest down or up as a crawl operation carrying the authored chest direction, support limbs, travel and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal crawl declaration from props unchanged with no helper or gait computation; the compiler plans the alternating limb motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.crawl declares: It declares crawling on hands with knees or feet while chest down or up as a crawl operation carrying the authored chest direction, support limbs, travel and window for the Motion compiler. The public SDK test packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts ("crawl travels on hands and knees through the authored window") exercises AutoMovieMotionHumanBase.crawl through AutoMovieMotionCompiler.human with its kind, cycle count and settled instant and expects a compiled crawl that lasts the authored window and places the hand contacts; the compiler currently refuses the operand because it has no service for crawl yet.

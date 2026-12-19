# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares crawling on hands with knees or feet while chest down or up as a crawl operation carrying the authored chest direction, support limbs, travel and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal crawl declaration from props unchanged with no helper or gait computation; the compiler plans the alternating limb motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionHumanBase.crawl declares: It declares crawling on hands with knees or feet while chest down or up as a crawl operation carrying the authored chest direction, support limbs, travel and window for the Motion compiler. The public SDK feature harness in packages/motions/src/executable/cases/feature/checkMotionFeatureCase.test.ts compiles the public templates that reach it and judges the shared joint-range, clearance, continuity and balance laws.

# src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.ts#AutoMovieMotionHumanBase.crawl

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Motion primitive. It declares crawling on hands with knees or feet while chest down or up as a crawl operation carrying the authored chest direction, support limbs, travel and window for the Motion compiler.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

The function returns the literal crawl declaration from props unchanged with no helper or gait computation; the compiler plans the alternating limb motion.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

The passing test `"movement, apparatus, climbing, rolling and swimming base builders declare valid operations"` in `packages/motions/src/primitives/human/authoring/locomotion/AutoMovieMotionHumanBase.test.ts` exercises `AutoMovieMotionHumanBase.crawl` via `prepareCrabWalk` and admits it through `AutoMovieCompiler.motion.program`. Played hands-and-knees, bear-crawl, and crab-walk playback are exercised by the passing test `"the three forms of travel on hands and feet reach their travel phase"` in `packages/motions/src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`.

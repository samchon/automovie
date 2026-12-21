# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declare fixed lowering and settling phases for crawlDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Builds AutoMovieMotionHumanBase.crawlDown with quadruped posture and fixed lower, palms and optional still down phases from props.toPalms, props.settle and props.hold. Computes no palm descent heights, knee-flexion curves or ground-contact offsets.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` (`"fixed palm and knee transfer times lead into three diagonal crawl cycles"`). The test prepares `crawlDown` (`toPalms: 2`, `settle: 1`, `hold: 0.5`) followed by `crawl` through `AutoMovieCompiler.motion.prepare`, checking palm and knee contact timings, floor support, and continuity into the following crawl.

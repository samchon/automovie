# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Lowers from standing to hands and knees through floorCrawlDown, which declares lower, palms and down phases around an AutoMovieMotionHumanBase.crawlDown operation and returns the prepared descent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorCrawlDown only assembles literal phase lengths from authored toPalms, settle and hold with a crawlDown declaration and compiles through prepareFloorBase with a deliberate crawl cut; the compiler solves the hand and knee contacts.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.crawlDown declares: Lowers from standing to hands and knees through floorCrawlDown, which declares lower, palms and down phases around an AutoMovieMotionHumanBase.crawlDown operation and returns the prepared descent. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

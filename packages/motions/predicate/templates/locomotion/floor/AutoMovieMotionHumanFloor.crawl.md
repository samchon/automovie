# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Crawls the authored cycles through floorCrawl, which composes an AutoMovieMotionHumanBase.crawl from start through down with settling and down phases plus optional everyday balance and returns the prepared crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorCrawl builds literal crawl and phase declarations from kind, count and manner, adds balance through declareEverydayBalance and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler resolves the alternating limb gait and any balance correction.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.crawl declares: Crawls the authored cycles through floorCrawl, which composes an AutoMovieMotionHumanBase.crawl from start through down with settling and down phases plus optional everyday balance and returns the prepared crawl. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

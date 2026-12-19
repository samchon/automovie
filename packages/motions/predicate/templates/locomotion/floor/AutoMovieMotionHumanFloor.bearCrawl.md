# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorCrawl with the authored floor-crawl context and the bear kind, composing a crawl over settling and down phases to return the prepared bear crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

bearCrawl forwards the context and literal bear kind to floorCrawl, which builds the Base.crawl and phase declarations and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler solves the hands-and-feet gait and balance.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.bearCrawl declares: Calls floorCrawl with the authored floor-crawl context and the bear kind, composing a crawl over settling and down phases to return the prepared bear crawl. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

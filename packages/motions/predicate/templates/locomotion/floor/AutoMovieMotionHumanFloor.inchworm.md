# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorCrawl with the authored floor-crawl context and the inchworm kind, composing the hands-out and feet-in crawl over settling and down phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

inchworm passes only the literal inchworm kind to floorCrawl, which constructs the crawl and phase declarations and binds them to its module-constant AutoMovieMotionCompiler.human composition; the compiler computes the plank, step-in and rising motion.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanFloor.inchworm declares: Calls floorCrawl with the authored floor-crawl context and the inchworm kind, composing the hands-out and feet-in crawl over settling and down phases to return the prepared result. The public SDK feature cases in packages/motions/src/executable/cases/feature/floorFeatures.ts ("getUp", "lieDown", "floor-lie-still") compile it and judge the compiled result together with the shared joint-range, clearance, continuity and balance verdicts.

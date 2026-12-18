# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.inchworm

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorCrawl with the authored floor-crawl context and the inchworm kind, composing the hands-out and feet-in crawl over settling and down phases to return the prepared result.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

inchworm passes only the literal inchworm kind to floorCrawl, which constructs the crawl and phase declarations and compiles through prepareBuiltinMotion; the compiler computes the plank, step-in and rising motion.

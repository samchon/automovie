# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Calls floorCrawl with the authored floor-crawl context and the bear kind, composing a crawl over settling and down phases to return the prepared bear crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

bearCrawl forwards the context and literal bear kind to floorCrawl, which builds the Base.crawl and phase declarations and compiles through prepareBuiltinMotion; the compiler solves the hands-and-feet gait and balance.

# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Crawls the authored cycles through floorCrawl, which composes an AutoMovieMotionHumanBase.crawl from start through down with settling and down phases plus optional everyday balance and returns the prepared crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

floorCrawl builds literal crawl and phase declarations from kind, count and manner, adds balance through declareEverydayBalance and compiles via prepareBuiltinMotion; the compiler resolves the alternating limb gait and any balance correction.

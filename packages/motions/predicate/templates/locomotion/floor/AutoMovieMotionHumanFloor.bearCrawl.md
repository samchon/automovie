# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.bearCrawl

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Select bear support for a counted crawl.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Forwards props to crawl with kind set to "bear" so AutoMovieMotionHumanBase.crawl runs hands-and-feet travel without knee support. Computes no hip elevation, knee clearance or contralateral hand-foot phasing.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts` ("the three forms of travel on hands and feet reach their travel phase"). The test compiles `bearCrawl` for 2 cycles (`stride: 0.35`, `lift: 0.04`, `lower: 1`, `cycle: 1.2`) and asserts the `down` cue precedes `action.interval.end`.

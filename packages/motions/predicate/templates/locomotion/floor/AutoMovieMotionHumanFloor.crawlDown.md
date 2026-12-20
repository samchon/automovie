# src/templates/locomotion/floor/AutoMovieMotionHumanFloor.ts#AutoMovieMotionHumanFloor.crawlDown

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Declare fixed lowering and settling phases for crawlDown.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The template names the phases and supports. The compiler resolves body placement, contact continuity and operation durations.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/locomotion/floor/AutoMovieMotionHumanFloor.test.ts`. The test checks the two palm contact times, the transfer to the next action and floor support. This SDK case is unverified.

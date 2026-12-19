# src/primitives/entity/fixture/AutoMovieMotionFixture.ts#AutoMovieMotionFixture.swing

## @evidence .agents/skills/contracts/primitives.md#motion-compiler-boundary

Returns an entity movement placing a playground swing and declaring pumping parameters with a 59-degree limit; the compiler integrates swings.

## @evidence .agents/skills/contracts/primitives.md#no-hidden-calculation

Builds the literal swing travel from the hanger link, pendulum settings and limit constant, without computing swing angles or increments.

## @evidence .agents/skills/contracts/primitives.md#feature-promise-test

AutoMovieMotionFixture.swing: Returns an entity movement placing a playground swing and declaring pumping parameters with a 59-degree limit; the compiler integrates swings. The public SDK test `packages/motions/src/primitives/entity/fixture/AutoMovieMotionFixture.test.ts` ("a pumped swing widens its arc and names each turn") exercises `AutoMovieMotionFixture.swing` directly and asserts that a pumped swing widens its arc and names each turn.

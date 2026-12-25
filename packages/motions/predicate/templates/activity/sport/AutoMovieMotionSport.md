# src/templates/activity/sport/AutoMovieMotionSport.ts#AutoMovieMotionSport.implementHit

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`implementHit` returns one act of the blow and the flight of the struck thing.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The blow and the way the thing leaves are inputs; the speed of the end is left to the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSport.test.ts:22-47` plays one `leaves` of type `place` with `goes: null`, `raises: []` and no grips; a speed, a held implement, a way of the body and raised ends are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

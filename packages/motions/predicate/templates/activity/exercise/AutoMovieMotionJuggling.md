# src/templates/activity/exercise/AutoMovieMotionJuggling.ts#AutoMovieMotionJuggling.juggle

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`juggle` returns one act: the things wait in their ends, the pattern repeats and the last holds take them.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Holds, pattern, times and stance are inputs, and the flights follow from them in the compiler.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionJuggling.test.ts:22-50` plays one thing with `stance: UNSTATED` and a finite `lasts`; `after: []`, `lasts: null` and ends of two bodies are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

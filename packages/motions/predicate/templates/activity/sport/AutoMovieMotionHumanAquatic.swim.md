# src/templates/activity/sport/AutoMovieMotionHumanAquatic.ts#AutoMovieMotionHumanAquatic.swim

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The swim operand drives both the surface support and the cycle clock.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Template `AutoMovieMotionHumanAquatic.swim` creates `count` cycle phases (`cycle1`..`cycle<count>`) keyed to `stroke` operation events (`stroke2`..`stroke<count>`) and delegates the base operand to `AutoMovieMotionHumanBase.swim`, leaving stroke speed, cadence and water forces to the compiler.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

Test suite `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanAquatic.test.ts` exercises `AutoMovieMotionHumanAquatic.swim` in "cycle names and stroke events refer to the same measured instants".

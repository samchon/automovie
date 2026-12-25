# src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.ts#AutoMovieMotionSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stage` returns one act that takes and stows the first thing, takes the second one and puts only that one down.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function chains the four parts; their places, times and grips are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSelectiveSetDown.test.ts:30-49` passes `stance: UNSTATED`, `closes: null` and `holds: null`; stated stances and closing members are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

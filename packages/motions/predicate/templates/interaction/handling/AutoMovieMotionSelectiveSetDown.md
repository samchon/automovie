# src/templates/interaction/handling/AutoMovieMotionSelectiveSetDown.ts#AutoMovieMotionSelectiveSetDown.stage

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`stage` returns one act that takes and stows the first thing, takes the second one and puts only that one down.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function chains the four parts; their places, times and grips are the author's.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionSelectiveSetDown.test.ts` plays `stage` with `stance: UNSTATED` and stated stances, `closes: null` and closing members, and `holds: null` and finite `holds` through the SDK. Local Vitest was not yet run per PR #7530 rules.

- satisfied: true

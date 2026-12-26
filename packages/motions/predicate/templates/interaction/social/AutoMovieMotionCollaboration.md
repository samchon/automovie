# src/templates/interaction/social/AutoMovieMotionCollaboration.ts#AutoMovieMotionCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bucketBrigadePass` combines `rest`, `pickUp`, `handOver` and `putDown` in one act. A supplied support bears each item from the beginning of the line until its lift. Each transfer waits for the holder to finish the preceding step and the next holder to return.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function orders the steps from the authored line and takes every place, time and pose from it; which holder is free follows from the list itself.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCollaboration.test.ts` checks that a waiting item remains at its source with either body order. The complete transfers still fail. The first holder misses the first item during a handoff and the two-change relay reports a conflict between a join and a touch. Verify grip continuity and placement through release in both cases.

- satisfied: false

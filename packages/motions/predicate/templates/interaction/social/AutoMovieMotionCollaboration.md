# src/templates/interaction/social/AutoMovieMotionCollaboration.ts#AutoMovieMotionCollaboration.bucketBrigadePass

## @evidence .agents/skills/contracts/templates.md#primitive-composition

`bucketBrigadePass` returns one act in which each thing is picked up, handed along and put down, with each step waiting for the slower of the previous step and the holder's release of the thing before.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The function orders the steps from the authored line and takes every place, time and pose from it; which holder is free follows from the list itself.

- satisfied: true

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

`AutoMovieMotionCollaboration.test.ts:25-59` plays two things over one change with empty `bearings`/`balanced`, `carry: null`, `returns: null` and `closes: null`; a line of two or more changes, a stance, returns and gripping members are not observed. Required: play them. The suite was not run in this review.

- satisfied: false

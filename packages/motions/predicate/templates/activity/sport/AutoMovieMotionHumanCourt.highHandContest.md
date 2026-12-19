# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouch, optional look at target and both palms rising from ready to high contest with follow-through and return; the compiler solves the arms and balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHighHandContest, which writes literal phase seconds, crouch depth and pitch, and arm elbow and palm share targets from fixed authored values, without computing the contest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.highHandContest promises both hands rising from the ready crouch toward the authored point and returning to where they began. The feature case `court-high-hand-contest` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` contests a point 2.7 m high and requires the events `ready`, `stroke`, `strokeEnd` and `relax` in that order, each palm higher at `stroke` than at the film's start, and each palm back within the site tolerance of its starting place at the film's end.

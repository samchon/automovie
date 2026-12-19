# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouch, optional look at target and both palms rising from ready to high contest with follow-through and return; the compiler solves the arms and balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHighHandContest, which writes literal phase seconds, crouch depth and pitch, and arm elbow and palm share targets from fixed authored values, without computing the contest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.highHandContest: Composes the crouch, optional look at target and both palms rising from ready to high contest with follow-through and return; the compiler solves the arms and balance. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court highHandContest prepares the laid contest over the authored point") exercises `AutoMovieMotionHumanCourt.highHandContest` directly and asserts that court highHandContest prepares the laid contest over the authored point.

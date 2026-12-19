# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.highHandContest

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouch, optional look at target and both palms rising from ready to high contest with follow-through and return; the compiler solves the arms and balance.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playHighHandContest, which writes literal phase seconds, crouch depth and pitch, and arm elbow and palm share targets from fixed authored values, without computing the contest.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.highHandContest` keeps its promise: Composes the crouch, optional look at target and both palms rising from ready to high contest with follow-through and return; the compiler solves the arms and balance. The namespace SDK cases in `packages/motions/src/executable/cases/feature/catchFeatures.ts` (catchFeatures) and `packages/motions/src/executable/cases/feature/courtFeatures.ts` (courtFeatures) exercise the shared template behavior and motion bounds of joint limits, clearance, continuity and determinism; no dedicated case yet drives this function's own options.

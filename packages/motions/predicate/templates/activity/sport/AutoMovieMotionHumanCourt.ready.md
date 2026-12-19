# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouched athletic ready stance with set, hold and optional relax phases, gaze at a point or opponent, and raised hands; the compiler solves the stance, balance and head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fills literal defaults set 0.28, relax 0, depth 0.1, pitch 16 and ready key table, chooses watch target literals from authored at or opponent and yields head when unwatched, without solving the pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.ready promises a crouched athletic stance on planted feet, which stays crouched when no relax seconds are authored. The feature case `court-ready` in `packages/motions/src/executable/cases/feature/courtFeatures.ts` holds the stance 0.6 s and requires `ready` before `relax`, the hips still lower at the film's end than at its start, and neither sole sliding farther than the slip tolerance from `ready` to the film's end.

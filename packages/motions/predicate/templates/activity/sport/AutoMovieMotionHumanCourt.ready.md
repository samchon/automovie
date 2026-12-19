# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouched athletic ready stance with set, hold and optional relax phases, gaze at a point or opponent, and raised hands; the compiler solves the stance, balance and head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fills literal defaults set 0.28, relax 0, depth 0.1, pitch 16 and ready key table, chooses watch target literals from authored at or opponent and yields head when unwatched, without solving the pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

AutoMovieMotionHumanCourt.ready: Composes the crouched athletic ready stance with set, hold and optional relax phases, gaze at a point or opponent, and raised hands; the compiler solves the stance, balance and head. The public SDK test `packages/motions/src/templates/activity/sport/AutoMovieMotionHumanSportTemplates.test.ts` ("court ready prepares the crouched athletic ready stance") exercises `AutoMovieMotionHumanCourt.ready` directly and asserts that court ready prepares the crouched athletic ready stance.

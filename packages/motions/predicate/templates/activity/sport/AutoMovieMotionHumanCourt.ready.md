# src/templates/activity/sport/AutoMovieMotionHumanCourt.ts#AutoMovieMotionHumanCourt.ready

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the crouched athletic ready stance with set, hold and optional relax phases, gaze at a point or opponent, and raised hands; the compiler solves the stance, balance and head.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Fills literal defaults set 0.28, relax 0, depth 0.1, pitch 16 and ready key table, chooses watch target literals from authored at or opponent and yields head when unwatched, without solving the pose.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanCourt.ready` keeps its promise: Composes the crouched athletic ready stance with set, hold and optional relax phases, gaze at a point or opponent, and raised hands; the compiler solves the stance, balance and head. The SDK cases in `packages/motions/src/executable/cases/feature/archeryFeatures.ts` (archery-loose) and `packages/motions/src/executable/cases/feature/armWrestleFeatures.ts` (social-arm-wrestle-*-wins) and `packages/motions/src/executable/cases/feature/bringFeatures.ts` (handling-bring-needle-tips) exercise this declaration through the compiled template paths that use it, including the shared motion bounds of joint limits, clearance, continuity and determinism.

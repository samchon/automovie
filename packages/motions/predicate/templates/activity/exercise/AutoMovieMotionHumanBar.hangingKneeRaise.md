# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.hangingKneeRaise

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Grip one overhead bar and raise both thighs to horizontal before lowering them.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compiler fits the knee bend and the hanging support together.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.test.ts` verifies `hangingKneeRaise` declaration structure and `compiler.motion.program(...)` admission on HEAD and passes. Full playback verification via `src/executable/cases/feature/apparatusFeatures.ts` remains pending.

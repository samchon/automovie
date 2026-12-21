# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use a wider overhand or closer underhand grip and alternate the pull and straight-arm hang.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compiler places the grips at opposite half-width offsets, holds straight overhead arms at `abduction: 180, flexion: 0`, releases hand grips at `landed`, and applies shoulder elevation at `grip`/`landed` with explicit `0` return at `hang`/`stood` only when authored. A chin-to-bar goal still requires a nonbearing head constraint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The public SDK test `packages/motions/src/templates/activity/exercise/AutoMovieMotionHumanBar.test.ts` ("pullUp places overhead grips at ±half-width, uses abduction 180 for straight overhead arms, releases hands at landed and forwards explicit shoulder elevation only when authored") verifies declaration structure and `compiler.motion.program(...)` admission on HEAD and passes. Full playback verification via `src/executable/cases/feature/apparatusFeatures.ts` remains pending.

# src/templates/activity/exercise/AutoMovieMotionHumanBar.ts#AutoMovieMotionHumanBar.pullUp

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Use a wider overhand or closer underhand grip and alternate the pull and straight-arm hang.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

The compiler places the grips at opposite half-width offsets, holds straight overhead arms at `abduction: 180, flexion: 0`, releases hand grips at `landed`, and applies shoulder elevation at `grip`/`landed` with explicit `0` return at `hang`/`stood` only when authored. A chin-to-bar goal still requires a nonbearing head constraint.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

See `src/templates/activity/exercise/AutoMovieMotionHumanBar.test.ts` and `src/executable/cases/feature/barFeatures.ts`. Check grip spacing, overhead straight-arm angles, explicit shoulder elevation keys, repeated top and bottom cues, hand release at `landed`, retained grips and the landing. This SDK case is unverified.

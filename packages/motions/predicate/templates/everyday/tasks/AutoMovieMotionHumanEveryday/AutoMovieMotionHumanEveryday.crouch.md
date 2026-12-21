# src/templates/everyday/tasks/AutoMovieMotionHumanEveryday.ts#AutoMovieMotionHumanEveryday.crouch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Both palms bear above the knees during the low hold between the descent and ascent.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanEveryday.crouch binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The feature cases in `packages/motions/src/executable/cases/feature/crouchFeatures.ts` (`"crouch-hold"` and `"crouch-kneel"`) compile `crouch` through `AutoMovieCompiler` via `checkMotionFeatureCase` and check the palm contacts, crouch height, and shared joint-range, clearance, continuity and balance verdicts.

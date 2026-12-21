# src/templates/carrier/AutoMovieMotionHumanMovingSupport.ts#AutoMovieMotionHumanMovingSupport.ride

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The standing rider tracks the moving deck with the authored sway and optional named floor surface for the full duration.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanMovingSupport.ride binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"a rigid ride identifies its missing carrier"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanMovingSupport.test.ts` verifies `AutoMovieMotionHumanMovingSupport.ride` emits a `stand` operand with `on: "deck"`, `sway: 0`, and optional `deck: "floor"`, and runs both forms through `AutoMovieCompiler.motion.prepare` without staging `deck`, verifying refusals with non-empty paths naming `"deck"`. Staged moving-deck rides are exercised in Gallery scene takes rather than this unit test.

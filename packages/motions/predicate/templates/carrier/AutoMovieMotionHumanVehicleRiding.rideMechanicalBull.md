# src/templates/carrier/AutoMovieMotionHumanVehicleRiding.ts#AutoMovieMotionHumanVehicleRiding.rideMechanicalBull

## @evidence .agents/skills/contracts/templates.md#primitive-composition

The astride rider reaches one live handle and keeps the other hand free.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

AutoMovieMotionHumanVehicleRiding.rideMechanicalBull binds authored values to public declarations. The compiler owns admission, timing, physical constraints and playback.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The passing test `"vehicle riding rideMechanicalBull refuses an unstaged bull"` in `packages/motions/src/templates/carrier/AutoMovieMotionHumanVehicleRiding.test.ts` runs `AutoMovieMotionHumanVehicleRiding.rideMechanicalBull` through `AutoMovieCompiler.motion.prepare` without staging `bull` and verifies a refusal with a non-empty finding path naming `"bull"`. Staged mechanical-bull playback is not exercised by this unit test.

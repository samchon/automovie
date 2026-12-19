# src/templates/activity/striking/AutoMovieMotionHumanStrike.ts#AutoMovieMotionHumanStrike.punch

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the hand strike from the guard with trunk turn, rear-foot pivot, guarding glove and dropped-guard fault; the compiler solves the punch, contact and recovery.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Delegates to playPunch, which writes literal delivered half phase from ranges, bend and surface tables, trunk turn from TURN and telegraph values from authored params, without calculating path or contact.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanStrike.punch` keeps its promise: Composes the hand strike from the guard with trunk turn, rear-foot pivot, guarding glove and dropped-guard fault; the compiler solves the punch, contact and recovery. The SDK test coverage in `packages/motions/src/executable/cases/feature/strikeFeatures.ts` (strike-punch-straight, strike-punch-beyond-reach) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

# src/templates/activity/sport/AutoMovieMotionHumanThrowing.ts#AutoMovieMotionHumanThrowing.throwBall

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the styled sports-ball throw with release angle and wrist scatter from skill through the throw template; the compiler solves the release and ball flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Creates a literal world target transform at the authored point with identity rotation and dominant-hand side default, then forwards ball, style and target to playThrow, without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanThrowing.throwBall` keeps its promise: Composes the styled sports-ball throw with release angle and wrist scatter from skill through the throw template; the compiler solves the release and ball flight. The SDK test coverage in `packages/motions/src/executable/cases/feature/throwFeatures.ts` (throw-*) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.

# src/templates/activity/sport/AutoMovieMotionHumanDarts.ts#AutoMovieMotionHumanDarts.throwDart

## @evidence .agents/skills/contracts/templates.md#primitive-composition

Composes the authored prepare, deliver, release, follow and recover throw with arm joint keys, dart launch toward the board and opening hand; the compiler solves the arm path, release and dart flight.

## @evidence .agents/skills/contracts/templates.md#no-hidden-calculation

Writes literal phase durations from the authored seconds, joint key declarations from the three supplied angle sets and a target launch from board and flight values plus flat hand shape, without computing the throw.

## @evidence .agents/skills/contracts/templates.md#feature-promise-test

The source function `AutoMovieMotionHumanDarts.throwDart` keeps its promise: Composes the authored prepare, deliver, release, follow and recover throw with arm joint keys, dart launch toward the board and opening hand; the compiler solves the arm path, release and dart flight. The SDK test coverage in `packages/motions/src/executable/cases/feature/dartFeatures.ts` (darts-throw-right) exercises this function's declared outcome, its options and refusals, and the shared motion bounds of joint limits, clearance, continuity and determinism.
